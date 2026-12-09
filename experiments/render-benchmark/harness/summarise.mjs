// Prints the results table from results/*.json.
import { readFileSync } from 'node:fs';

const apps = ['astro-vanilla', 'astro-preact', 'marko', 'qwik1', 'qwik'];
const read = (name) => JSON.parse(readFileSync(new URL(`../results/${name}.json`, import.meta.url)));
const kB = (bytes) => Number((bytes / 1000).toFixed(1));

const rows = apps.map((app) => {
  const first = read(app);
  const repeat = read(`${app}.repeat`);
  const baseline = read(`baseline.${app}`);
  const [serial, parallel] = first.load;
  const cpu = (serial.workerdCpuMsPerRequest + repeat.load[0].workerdCpuMsPerRequest) / 2;
  const baselineCpu = baseline.load[0].workerdCpuMsPerRequest;
  return {
    app,
    'cpu ms/req run 1': serial.workerdCpuMsPerRequest,
    'run 2': repeat.load[0].workerdCpuMsPerRequest,
    'baseline, same bytes': baselineCpu,
    'render cpu ms (difference)': Number((cpu - baselineCpu).toFixed(2)),
    'req/s, 1 connection': serial.requestsPerSecond,
    'req/s, 8 connections': parallel.requestsPerSecond,
    'first byte p50 ms': serial.firstByteMsP50,
    'html kB': kB(first.html.bytes),
    'html brotli kB': kB(first.html.brotliBytes),
    'inline script kB': kB(first.html.inlineScriptBytes),
    'js at load kB': kB(first.browser.scriptsAtLoad.bytes),
    'js at load brotli kB': kB(first.browser.scriptsAtLoad.brotliBytes),
    'js files': first.browser.scriptsAtLoad.files,
    'js after first click kB': kB(first.browser.scriptsAddedByFirstClick.bytes + first.browser.scriptsAddedBySort.bytes),
    'blocking ms at load, 4x': first.browser.blockingMsAtLoadMedian,
    'first click to update ms, 4x': first.browser.firstClickToUpdateMsMedian,
  };
});
console.table(Object.fromEntries(Object.keys(rows[0]).filter((key) => key !== 'app').map((key) => [key, Object.fromEntries(rows.map((row) => [row.app, row[key]]))])));
