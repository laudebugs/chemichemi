# Qwik 2 app: notes

## Versions (from package-lock.json)

| Package | Version |
|---|---|
| @qwik.dev/core | 2.0.0-rc.6 |
| @qwik.dev/router | 2.0.0-rc.6 |
| vite | 8.3.8 |
| wrangler | 4.172.1 |
| miniflare | 5.20261207.1 |
| workerd | 1.20261207.1 |
| typescript | 5.9.3 |

On 9 December 2026, Qwik 2 has no stable release. The npm `latest` tag of `@qwik.dev/core` and `@qwik.dev/router` is `2.0.0-rc.6`, published on 6 December 2026. The stable line is still Qwik 1 (`@builder.io/qwik` 1.20.5). Following SPEC.md, this app uses the newest Qwik 2 release candidate. It worked on Workers without any workaround.

The runtime reports itself as `q:version="2.0.0-rc.6-dev+b119295"` in the HTML, even though the published package is `2.0.0-rc.6`. That is cosmetic.

## How it was set up

1. `npx create-qwik@2.0.0-rc.6 empty`, the official starter.
2. `npx qwik add cloudflare-workers`, the official **Cloudflare Workers** integration that ships with `@qwik.dev/core` (docs: https://qwik.dev/docs/deployments/cloudflare-workers/). No Pages output had to be adapted by hand. The integration added:
   - `adapters/cloudflare-workers/vite.config.ts`, which reuses the `cloudflarePagesAdapter` vite plugin from `@qwik.dev/router` under another name.
   - `src/entry.cloudflare-pages.tsx`, which calls `createQwikRouter({ render })` from `@qwik.dev/router/middleware/cloudflare-pages` and exports `fetch`.
   - `wrangler.jsonc`, with `main: ./dist/_worker.js` and `assets: { binding: "ASSET", directory: "./dist" }`.
   - `public/.assetsignore`, which keeps `_worker.js` and `_routes.json` out of the static assets.
   - `public/_headers`, which sets immutable caching for `/build/*` and `/assets/*`.
3. Edits to the starter output:
   - In `wrangler.jsonc`: the name, and `compatibility_date` set to `2026-11-17`. The integration's `nodejs_compat` and `global_fetch_strictly_public` flags and `observability` are kept as generated.
   - In `package.json`: `preview` became `wrangler dev --port ${PORT:-8787}`. The starter's `vite preview` script, `entry.preview.tsx`, favicon, manifest, robots.txt, `global.css` and the unused CSS-modules TypeScript plugin were removed.

The build writes `dist/_worker.js` (`import { fetch } from "../server/entry.cloudflare-pages"; export default { fetch }`). The server bundle goes to `server/` and the client assets to `dist/`. Wrangler bundles `_worker.js` with its default esbuild step. Requests that do not match a static asset go to the Worker.

## Scripts

- `npm run build` runs `qwik build`, which runs `build.client` (`vite build`), `build.server` (the adapter build), `tsc` and `eslint`.
- `npm run preview` runs `wrangler dev --port ${PORT:-8787}`. It serves the production build in local workerd. The port comes from `PORT` (default 8787). The `${PORT:-8787}` expansion needs a POSIX shell, so it works on Linux and macOS but not in `cmd.exe`.

## Rendering

- `/` is rendered by the Worker on every request. The adapter's SSG step runs during the build, as it does by default, but no route opts into prerendering, so it emits no HTML; there is no `index.html` in `dist/`. Its only output is `dist/sitemap.xml`. The response has no `Cache-Control` header.
- Components: `routes/layout.tsx` (it provides the cart context and renders `Header`, the route, and `Footer`), `routes/index.tsx` (breadcrumb, toolbar, grid), `components/product-card.tsx`, `components/rating.tsx`, `components/header.tsx` and `components/footer.tsx`. Text goes through JSX, so Qwik escapes it.
- `products.json` is imported directly from `../../shared` through `src/lib/products.ts`. `styles.css` is imported from `../../shared` with Vite's `?inline` suffix and registered with `useStyles$` in `root.tsx`. Qwik emits it as one `<style q:style>` element in `<head>`. Vite's default CSS minifier rewrites the CSS, for example by reordering declarations, but adds nothing to it. No shared file was copied.
- Streaming: the response uses `Transfer-Encoding: chunked` and arrives in about 12 chunks. Locally, the first chunk arrived only about 3 ms before the last one (about 73 ms against about 75 ms), so in practice the whole page is rendered before the first flush. The HTML is 148 KB, or 22.7 KB gzipped. Much of it is Qwik's serialised state (`qwik/state`, `qwik/vnode`): every product is passed as a prop to a card component, so all 60 products are serialised.

## Interactivity

- Cart: `layout.tsx` creates `useStore({ count: 0 })` and shares it with `useContextProvider(CartContext, …)`. `Header` and `ProductCard` read it with `useContext`, and the card's button runs `onClick$={() => cart.count++}`. The count is bound to its text node as a signal, so the header component never re-runs on the client. Only the DOM text changes.
- Sort: `routes/index.tsx` holds `useSignal<"unsorted" | "ascending" | "descending">`. A `useComputed$` derives the sorted list from it, and the grid is `visibleProducts.value.map(p => <ProductCard key={p.id} …/>)`. Qwik reorders the keyed cards. There is no hand-written DOM code.

## Loader and preload strategy (the template's default, left unchanged)

Qwik 2 does not use a service worker; none is registered, and `navigator.serviceWorker.controller` is null. The default strategy works like this:

- In `<head>`, a `<link rel="modulepreload">` loads the qwikloader chunk, and an inline `import()` of it runs straight away. The qwikloader is about 5 KB raw, 2.4 KB gzipped. It installs the global event listeners that resume the app on interaction.
- `<link rel="modulepreload" fetchpriority="low">` hints cover the preloader, the Qwik core runtime and the router chunk. `<link rel="preload" as="fetch">` covers the bundle graph (`assets/*-bundle-graph.json`).
- After the `load` event, at idle time (`requestIdleCallback`), the preloader imports the bundles it predicts this page needs: the click handlers, the components that may re-render, and the chunk that holds the product data.

JavaScript measured in Chromium against the preview (raw bytes / gzip -9):

| When | Files | Raw | Gzip |
|---|---|---|---|
| Before `load` | qwikloader 5.2 KB, preloader 5.2 KB, Qwik core 98.6 KB, router 43.6 KB, a small shared chunk, bundle graph 1.9 KB | about 154 KB | about 57 KB |
| After `load`, at idle (preloader) | click handlers, `useComputed$`, `ProductCard`, `Rating`, route component, product data (16.5 KB) and four small chunks | about 20 KB | about 4.3 KB |
| After the first "Add to cart" click | nothing new | 0 | 0 |
| After the first sort click | nothing new | 0 | 0 |

By the time the user can click, the preloader has already fetched everything the clicks need, so no request goes out on interaction. Resumability means none of this code runs until an event fires: the core runtime is downloaded early but only executes when the first event is handled. The core and router chunks are fetched at low priority because they are `modulepreload` hints, not render-blocking scripts.

## Did not work as documented, or surprises

- The Cloudflare Workers docs page shows `wrangler.jsonc` without an `assets` block and shows Qwik 1 import paths (`@builder.io/qwik-city/middleware/cloudflare-pages`, `createQwikCity`). The integration that ships with Qwik 2 rc.6 is correct: it generates `assets`, `@qwik.dev/router/middleware/cloudflare-pages` and `createQwikRouter`.
- The Workers integration reuses the Pages adapter: the entry file is still named `entry.cloudflare-pages.tsx`, and the build still writes a Pages-style `_routes.json`, which Workers ignores and `.assetsignore` excludes from the assets.
- `wrangler dev` has no flag that turns off its file watcher. The preview serves the prebuilt `dist/_worker.js`, with no build command configured and no `--live-reload`, so nothing rebuilds unless `dist/` changes. Wrangler still bundles the entry with esbuild before serving it; that is its default and not a dev build of Qwik.
- Vite 8 prints warnings during the build that the starter's config uses features its future native config loader will not support: an import without a file extension, and a JSON import without attributes. It also suggests replacing `vite-tsconfig-paths` with `resolve.tsconfigPaths`. The starter config was left as generated.
- To run `verify.mjs`, the globally installed Playwright could not be resolved through `NODE_PATH`, because Node's ESM resolver ignores it. The check was run on an unmodified copy of `verify.mjs` in a scratch directory with a `node_modules` symlink to the global packages. Result: `PASS`.
