# Render benchmark: Astro, Marko and Qwik on local workerd

As of 9 December 2026. This is the first experiment from the [workers-native UI framework research](../../docs/research/workers-native-ui-framework/README.md). It ran on local workerd through Wrangler, not on deployed Workers.

## On this page, Astro without a UI framework rendered cheapest and Qwik 2 cost about ten times more

Five apps render the same storefront page (60 product cards, an add-to-cart counter, a price sort) on every request. [SPEC.md](SPEC.md) defines the page. Lower is better in every row except requests per second.

| Measure | Astro, plain script | Astro, Preact islands | Marko 6 | Qwik 1 | Qwik 2 (rc.6) |
|---|---|---|---|---|---|
| Render CPU per request, ms (app minus baseline) | 1.9 | 6.1 | 3.5 | 11.2 | 19.8 |
| workerd CPU per request, ms (run 1 / run 2) | 5.7 / 6.4 | 10.3 / 10.7 | 8.7 / 8.7 | 17.1 / 17.6 | 26.6 / 27.3 |
| Baseline for the same bytes, ms | 4.1 | 4.4 | 5.2 | 6.1 | 7.2 |
| Requests per second, 1 connection | 166 | 95 | 108 | 59 | 44 |
| Requests per second, 8 connections | 303 | 168 | 188 | 80 | 48 |
| Time to first byte, median ms | 5.3 | 9.4 | 7.9 | 15.5 | 20.7 |
| HTML, kB (Brotli) | 44.3 (3.3) | 78.4 (6.8) | 80.7 (8.9) | 111.8 (11.4) | 148.3 (13.8) |
| Inline script in the HTML, kB | 0 | 5.1 | 21.0 | 45.2 | 92.5 |
| JavaScript fetched by load plus idle, kB (Brotli) | 0.7 (0.4) | 20.2 (8.5) | 9.1 (4.1) | 79.7 (26.1) | 172.5 (54.3) |
| JavaScript fetched by the first clicks, kB | 0 | 0 | 0 | 0 | 0 |
| First click to updated count, ms, 4x CPU throttle | 2.1 | 8.8 | 4.7 | 36.1 | 98.8 |
| Server output, kB (gzip) | 489 (132) | 588 (160) | 177 (42) | 149 (52) | 301 (102) |

Versions: Astro 7.4.14 with `@astrojs/cloudflare` 14.4.10 and Preact 11.3.0; Marko 6.5.6 with `@marko/run` 0.11.21; Qwik 1.20.5; Qwik 2.0.0-rc.6; Wrangler 4.172.1 running workerd 1.20261207.1. Each app's `NOTES.md` lists the rest.

## What the numbers show

- **Serialised state drives the cost.** The inline script column tracks both render CPU and HTML size. Every app that keeps the product list reactive writes the 60 products into the page a second time.
- **Marko rendered a fully reactive page for 3.5 ms.** That is under Astro's Preact islands (6.1 ms), with half the JavaScript.
- **Qwik fetched its whole runtime before any click.** Its default preloader pulled 80 kB (Qwik 1) and 172 kB (Qwik 2) at idle. The first click then spent 36 ms and 99 ms on a throttled CPU, against 2 to 9 ms for the others.
- **Qwik 2 cost more than Qwik 1 on every measure here.** It is a release candidate; a stable release may differ.
- **Astro's server output is the largest**, at about three times Marko's.

Analysis: the plain-script Astro app wins because its interactivity is 0.7 kB of hand-written DOM code. That approach stops scaling when interactivity grows. Among apps where the framework owns the interactivity, Marko 6 was cheapest on the server and in the browser.

## What these numbers do not show

- **Not deployed Workers.** The apps ran under `wrangler dev` on a 4-core Xeon 2.3 GHz cloud machine. Deployed CPU time, cold starts and network effects were not measured.
- **CPU is process CPU.** The harness reads user plus system time of both workerd processes from `/proc`, so it includes HTTP handling and Wrangler's local proxy. The baseline row is a Worker returning the same HTML as a constant; the render figure is the difference.
- **One page, one data shape.** Data comes from an imported module, so no I/O, streaming of awaited data or caching is exercised.
- **One implementation per framework.** Each app follows its framework's documented style, and the choices matter. Passing the product list as props makes Qwik, Marko and the Preact island serialise it; a different component split would change the totals.
- **Blocking time did not separate the apps.** Long-task time at load ranged from 22 to 86 ms across five throttled runs with no stable order, so the table omits it. The raw values are in `results/`.
- **Two runs per app.** The CPU figures agreed within 0.7 ms between runs. No confidence interval was computed.

## Run it again

```
cd experiments/render-benchmark
for app in apps/*/; do (cd "$app" && npm install); done
mkdir -p node_modules && ln -sfn "$(npm root -g)/playwright" node_modules/playwright
./harness/run-all.sh
node harness/summarise.mjs
```

The Playwright link is needed because the scripts import a globally installed Playwright. `run-all.sh` builds each app, measures it twice, then measures the baseline once per app.

| Path | What it holds |
|---|---|
| [SPEC.md](SPEC.md) | The page, its behaviour and the fairness rules |
| `shared/` | Product data, styles and `verify.mjs`, which checks an app against the spec |
| `apps/` | The five apps and the baseline Worker; each app has a `NOTES.md` |
| `harness/` | `measure.mjs`, `run-all.sh` and `summarise.mjs` |
| `results/` | Raw JSON per run |
