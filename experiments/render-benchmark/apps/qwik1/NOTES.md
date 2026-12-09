# Qwik 1 (Qwik City) on Cloudflare Workers

This app deliberately uses the latest stable **Qwik 1** release, not Qwik 2 (the Qwik 2 app is `apps/qwik`). On 9 December 2026 `npm view @builder.io/qwik dist-tags` gave `latest: 1.20.5`.

## Versions (from package-lock.json)

| Package | Version |
|---|---|
| @builder.io/qwik | 1.20.5 |
| @builder.io/qwik-city | 1.20.5 |
| vite | 7.3.7 (the version the 1.20.5 starter pins) |
| wrangler | 4.172.1 |
| workerd / miniflare | 1.20261207.1 / 5.20261207.1 |
| typescript | 5.4.5 |
| vite-tsconfig-paths | 4.3.2 |

## Commands

- `npm run build` runs `qwik build`, the starter's script. It runs the client build (`vite build`), the server build (`vite build -c adapters/cloudflare-workers/vite.config.ts`) and a type check (`tsc --noEmit`).
- `npm run preview` runs `wrangler dev --port ${PORT:-8787} --no-live-reload`, so it serves the production build in local workerd. It does not rebuild: run `npm run build` first. Wrangler has no switch to turn off its own file watcher, but `dist/` only changes on a build.

## Cloudflare adapter

Qwik 1.20.5 ships an official **`cloudflare-workers`** adapter starter (`npm run qwik add cloudflare-workers`, docs at qwik.dev/docs/deployments/cloudflare-workers/). I used that starter's files as it generates them, so no Pages output had to be adapted by hand. The starter is a thin layer over the Pages adapter:

- `adapters/cloudflare-workers/vite.config.ts` imports `cloudflarePagesAdapter` from `@builder.io/qwik-city/adapters/cloudflare-pages/vite` and renames it.
- `src/entry.cloudflare-pages.tsx` creates the fetch handler with `createQwikCity` from `@builder.io/qwik-city/middleware/cloudflare-pages`. The file keeps its Pages name because the adapter writes `dist/_worker.js` as `import { fetch } from "../server/entry.cloudflare-pages"`.
- `wrangler.jsonc` sets `main: ./dist/_worker.js` and `assets.directory: ./dist`. `public/.assetsignore` keeps `_worker.js`, `_routes.json`, `_headers` and `_redirects` out of the uploaded assets.

Workers static assets serve `/build/*` and `/assets/*` before the Worker runs. `/` has no static file, so every request for it runs the Worker.

Changes from the starter, each for a stated reason:

- **Binding name `ASSETS`, not the starter's `ASSET`.** The middleware calls `env.ASSETS.fetch()` when a static path reaches the Worker. With the starter's name, that call would throw. The benchmark page never takes that path.
- `compatibility_date` is 2026-11-17, as SPEC.md requires. I kept the starter's `compatibility_flags` (`nodejs_compat`, `global_fetch_strictly_public`) and dropped `observability`.
- I dropped `_redirects`, which is empty in the starter, and `worker-configuration.d.ts`, which this app does not use.
- From the base starter I dropped ESLint and Prettier, the duplicate-dependency check in `vite.config.ts`, and the dev and preview server headers. None of them affects the production output.

## How the page is rendered

`GET /` is server-rendered on every request. In the Worker, `createQwikCity` runs `renderToStream` (`src/entry.ssr.tsx`, unchanged from the starter). Nothing is prerendered: the adapter's SSG step runs, but with no `ssg.include` it emits only `404.html` and `sitemap.xml`, and there is no `dist/index.html`.

**Streaming.** The response streams with `Transfer-Encoding: chunked`. The middleware returns a `Response` over a `TransformStream`, and Qwik writes into it as it renders. Qwik's default in-order strategy is `auto`: it buffers about 50 kB before the first flush and about 30 kB before each later flush.

**Caching.** The middleware caches responses in the Cache API only when the hostname is not `localhost`/`127.0.0.1`, the port is empty, and the response sets a cacheable `Cache-Control`. None of those holds here, so no response is cached.

Components follow the Qwik City layout:

- `root.tsx`: `QwikCityProvider`, `<head>` with the inlined shared CSS, `RouterOutlet`.
- `routes/layout.tsx`: provides the cart context and renders `Header`, the page slot and `Footer`.
- `routes/index.tsx`: breadcrumb, toolbar and grid.
- `components/product-card.tsx` and `components/rating.tsx`.

The shared files are imported from `../../shared`, not copied:

- `products.json` is a JSON module import.
- `styles.css` is imported with `?inline` and passed to `useStyles$` in `root.tsx`. The root component renders before `<head>` closes, so Qwik emits the CSS as a `<style q:style>` element inside `<head>`. When I first called `useStyles$` from `layout.tsx`, the style landed at the top of `<body>` instead. Vite minifies the CSS: `*::before` becomes `*:before`.

Text is escaped by Qwik's JSX renderer.

The HTML is 111.8 kB uncompressed. 44 kB of that is the `qwik/json` state that makes the page resumable: product props, the cart store and the sort signal, plus the subscription graph that maps each signal to the DOM nodes and components it updates.

## How interactivity is wired

- **Cart.** `layout.tsx` creates `useStore({ count: 0 })` and provides it with `useContextProvider(CartContext, …)`. `Header` and `ProductCard` read it with `useContext`. Each "Add to cart" button has `onClick$={() => cart.count++}`. On resume only the `<span data-testid=cart-count>` text node is updated; no component re-renders.
- **Sort.** `routes/index.tsx` holds `useSignal<SortOrder>`, derives the list with `useComputed$`, and renders `visibleProducts.value.map(p => <ProductCard key={p.id} …/>)`. Clicking `[data-testid=sort]` sets the signal. Qwik then re-renders the route component in the browser and reorders the keyed cards. There is no hand-written DOM code.

No hydration step runs. The inline qwikloader listens for `click` on the document and loads the symbol named in the `on:click` attribute when the user clicks.

## JavaScript sent to the browser

I measured this with Playwright against `npm run preview`. Sizes are uncompressed; wrangler serves them gzip-encoded.

**Before any click (on load), about 79.7 kB of JS plus a 1.4 kB bundle graph:**

| What | Size |
|---|---|
| qwikloader, `<script type=module src=/build/q-…js>` | 3.1 kB |
| preloader, which reads `/assets/…-bundle-graph.json` | 3.7 kB |
| Qwik core, `modulepreload`ed by the server | 50.5 kB |
| QwikCity SPA-init symbol, loaded on the `qinit` event | 2.2 kB |
| Preloaded by the preloader: the two click handlers and the route, card and rating component bundles, the cart context and the price formatter | about 4 kB |
| `products.json` bundle, preloaded because the sort handler re-renders the route component | 16.5 kB |

**After the first click (add to cart or sort):** no new requests. Every module that either click needs was already preloaded on load, so the click only executes code that is already in the module cache.

**Default loader and prefetch strategy.** I kept the starter's defaults and did not tune them. Qwik 1.20 does **not** register a service worker; the starter includes no `ServiceWorkerRegister`, and Playwright found 0 registrations. The server instead emits:

- `<link rel="modulepreload">` for the qwikloader and the core;
- a small inline module script that starts the **preloader** with the bundle graph JSON;
- a `<script q:type="preload">` that lists the bundles for the event handlers present on the page.

The preloader then `modulepreload`s those bundles by their predicted probability of use. On this page that is every handler, so all of them load at once.

## What did not work as documented, and surprises

- **The adapter starter names a binding the middleware does not read.** The `cloudflare-workers` starter's `wrangler.jsonc` binds the assets as `ASSET`, but the middleware reads `env.ASSETS`. I named the binding `ASSETS`.
- **The adapter is still the Pages one underneath.** The Workers adapter reuses the Pages adapter, so the build still writes Pages-only files into `dist/`: `_routes.json` and `_worker.js`, which `.assetsignore` hides. The entry file also keeps the name `entry.cloudflare-pages.tsx`.
- **The HTML reports a dev version string.** It contains `q:version="1.20.5-dev+06e67c2"`, although the npm package is the 1.20.5 release.
- **`verify.mjs` needs a resolve hook to find the global Playwright.** `NODE_PATH=$(npm root -g)` does not work, because Node ignores `NODE_PATH` for ESM `import`. I ran the unmodified `verify.mjs` with a one-line `--import` resolve hook, written in a scratch folder outside the repository, that maps `playwright` to the global install. Result: **PASS** on port 8834.
- **The build prints a cache-headers warning.** It says "Make sure that you are serving the built files with proper cache headers". The starter's `public/_headers` covers this: `/build/*` and `/assets/*` are immutable, and wrangler reports "Parsed 3 valid header rules".
