// Measures one app: server cost under local workerd, response size, and browser cost.
// usage: node harness/measure.mjs <app-name> [port] [--page=<path>] [--load-only] [--out=<result-name>]
// --page measures another path (the baseline app serves each app's captured HTML at /<app-name>).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const appName = process.argv[2];
const port = Number(process.argv[3] ?? 8900);
const root = new URL('..', import.meta.url).pathname;
const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
const loadOnly = process.argv.includes('--load-only');
const resultName = option('out') ?? appName;
const url = `http://127.0.0.1:${port}/${option('page') ?? ''}`;

const WARMUP_REQUESTS = 500;
const LOAD_SECONDS = 20;
const BROWSER_RUNS = 5;
const CPU_THROTTLE = 4;
const CLOCK_TICKS_PER_SECOND = 100;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * p))];
const round = (value, digits = 2) => Number(value.toFixed(digits));

// --- server process -------------------------------------------------------

function startPreview() {
  const child = spawn('npm', ['run', 'preview'], {
    cwd: `${root}apps/${appName}`,
    env: { ...process.env, PORT: String(port), NODE_ENV: 'production', CI: '1' },
    detached: true,
    stdio: 'ignore',
  });
  return child;
}

async function waitUntilServing() {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch(url);
      await response.arrayBuffer();
      if (response.status === 200) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`${appName} did not serve ${url} within 60 s`);
}

function descendantPids(rootPid) {
  const parentOf = new Map();
  for (const entry of readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = readFileSync(`/proc/${entry}/stat`, 'utf8');
      parentOf.set(Number(entry), Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]));
    } catch {}
  }
  const found = [];
  const queue = [rootPid];
  while (queue.length) {
    const current = queue.pop();
    for (const [pid, parent] of parentOf) if (parent === current) { found.push(pid); queue.push(pid); }
  }
  return found;
}

function workerdPids(rootPid) {
  return descendantPids(rootPid).filter((pid) => {
    try { return readFileSync(`/proc/${pid}/comm`, 'utf8').trim() === 'workerd'; } catch { return false; }
  });
}

function cpuMilliseconds(pids) {
  let ticks = 0;
  for (const pid of pids) {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
    const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    ticks += Number(fields[11]) + Number(fields[12]); // utime + stime
  }
  return (ticks * 1000) / CLOCK_TICKS_PER_SECOND;
}

// --- load ----------------------------------------------------------------

async function timedRequest() {
  const started = performance.now();
  const response = await fetch(url);
  const reader = response.body.getReader();
  let firstByte;
  let chunks = 0;
  for (;;) {
    const { done } = await reader.read();
    if (done) break;
    firstByte ??= performance.now() - started;
    chunks++;
  }
  return { firstByte, total: performance.now() - started, chunks };
}

async function runLoad(concurrency, pids) {
  const samples = [];
  const cpuBefore = cpuMilliseconds(pids);
  const deadline = performance.now() + LOAD_SECONDS * 1000;
  const started = performance.now();
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (performance.now() < deadline) samples.push(await timedRequest());
  }));
  const elapsedSeconds = (performance.now() - started) / 1000;
  const cpuUsed = cpuMilliseconds(pids) - cpuBefore;
  return {
    concurrency,
    requests: samples.length,
    requestsPerSecond: round(samples.length / elapsedSeconds, 1),
    workerdCpuMsPerRequest: round(cpuUsed / samples.length, 3),
    firstByteMsP50: round(median(samples.map((s) => s.firstByte))),
    firstByteMsP99: round(percentile(samples.map((s) => s.firstByte), 0.99)),
    totalMsP50: round(median(samples.map((s) => s.total))),
    totalMsP99: round(percentile(samples.map((s) => s.total), 0.99)),
    bodyChunksP50: median(samples.map((s) => s.chunks)),
  };
}

// --- response size --------------------------------------------------------

async function measureHtml() {
  const response = await fetch(url, { headers: { 'accept-encoding': 'identity' } });
  const body = Buffer.from(await response.arrayBuffer());
  if (appName !== 'baseline') {
    mkdirSync(`${root}tmp`, { recursive: true });
    writeFileSync(`${root}tmp/${appName}.html`, body); // the baseline app is built from these
  }
  return {
    bytes: body.length,
    gzipBytes: gzipSync(body, { level: 6 }).length,
    brotliBytes: brotliCompressSync(body).length,
    inlineScriptBytes: [...body.toString().matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].reduce((sum, m) => sum + m[1].length, 0),
  };
}

// --- browser --------------------------------------------------------------

async function browserRun(browser, throttle) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  if (throttle > 1) await client.send('Emulation.setCPUThrottlingRate', { rate: throttle });

  const scripts = new Map(); // requestId -> url
  client.on('Network.responseReceived', (event) => {
    if (event.type === 'Script' || /javascript/.test(event.response.mimeType)) scripts.set(event.requestId, event.response.url);
  });
  const finished = new Set();
  client.on('Network.loadingFinished', (event) => finished.add(event.requestId));

  const sizeOfScripts = async (alreadyCounted) => {
    let raw = 0, brotli = 0, count = 0;
    for (const [requestId] of scripts) {
      if (alreadyCounted.has(requestId) || !finished.has(requestId)) continue;
      alreadyCounted.add(requestId);
      const { body, base64Encoded } = await client.send('Network.getResponseBody', { requestId }).catch(() => ({ body: '' }));
      const bytes = Buffer.from(body, base64Encoded ? 'base64' : 'utf8');
      raw += bytes.length;
      brotli += brotliCompressSync(bytes).length;
      count++;
    }
    return { files: count, bytes: raw, brotliBytes: brotli };
  };

  await page.addInitScript(() => {
    window.__blocking = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__blocking += Math.max(0, entry.duration - 50);
    }).observe({ type: 'longtask', buffered: true });
  });

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000); // lets idle-time prefetching finish
  const counted = new Set();
  const scriptsAtLoad = await sizeOfScripts(counted);
  const blockingAtLoad = await page.evaluate(() => window.__blocking);

  // First interaction: time from the click to the cart count changing.
  const clickToUpdateMs = await page.evaluate(() => new Promise((resolve) => {
    const count = document.querySelector('[data-testid=cart-count]');
    const button = document.querySelector('button.add:not([disabled])');
    const started = performance.now();
    const tick = () => (count.textContent.trim() === '1' ? resolve(performance.now() - started) : requestAnimationFrame(tick));
    button.click();
    tick();
  }));
  await page.waitForTimeout(1000);
  const scriptsAfterClick = await sizeOfScripts(counted);

  await page.click('[data-testid=sort]');
  await page.waitForTimeout(1000);
  const scriptsAfterSort = await sizeOfScripts(counted);
  const blockingTotal = await page.evaluate(() => window.__blocking);

  await context.close();
  return { scriptsAtLoad, scriptsAfterClick, scriptsAfterSort, blockingAtLoad, blockingTotal, clickToUpdateMs };
}

async function measureBrowser() {
  const browser = await chromium.launch();
  const unthrottled = await browserRun(browser, 1);
  const throttledRuns = [];
  for (let run = 0; run < BROWSER_RUNS; run++) throttledRuns.push(await browserRun(browser, CPU_THROTTLE));
  await browser.close();
  return {
    scriptsAtLoad: unthrottled.scriptsAtLoad,
    scriptsAddedByFirstClick: unthrottled.scriptsAfterClick,
    scriptsAddedBySort: unthrottled.scriptsAfterSort,
    cpuThrottle: CPU_THROTTLE,
    blockingMsAtLoadMedian: round(median(throttledRuns.map((r) => r.blockingAtLoad)), 0),
    blockingMsTotalMedian: round(median(throttledRuns.map((r) => r.blockingTotal)), 0),
    firstClickToUpdateMsMedian: round(median(throttledRuns.map((r) => r.clickToUpdateMs)), 1),
  };
}

// --- main -----------------------------------------------------------------

const preview = startPreview();
try {
  await waitUntilServing();
  const pids = workerdPids(preview.pid);
  if (pids.length === 0) throw new Error('no workerd process found under the preview command');
  for (let i = 0; i < WARMUP_REQUESTS; i++) await timedRequest();

  const result = {
    app: resultName,
    measuredAt: new Date().toISOString(),
    workerdProcesses: pids.length,
    html: await measureHtml(),
    load: [await runLoad(1, pids), await runLoad(8, pids)],
    browser: loadOnly ? null : await measureBrowser(),
  };
  writeFileSync(`${root}results/${resultName}.json`, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally {
  // Wrangler leaves workerd running if only the npm process is signalled.
  for (const pid of [...descendantPids(preview.pid), preview.pid]) {
    try { process.kill(pid, 'SIGKILL'); } catch {}
  }
}
