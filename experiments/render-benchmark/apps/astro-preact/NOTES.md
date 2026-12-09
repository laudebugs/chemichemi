# Astro + Preact islands

## Versions (from package-lock.json)

| Package | Version |
|---|---|
| astro | 7.4.14 |
| @astrojs/cloudflare | 14.4.10 |
| @astrojs/preact | 6.1.6 |
| preact | 11.3.0 |
| nanostores | 1.5.5 |
| @nanostores/preact | 1.1.1 |
| wrangler | 4.172.1 (runs workerd 1.20261207.1) |
| vite | 8.4.2 |

Node 22.23.5. `compatibility_date` is 2026-11-17.

## Commands

- `npm run build` runs `astro build`. The adapter writes the Worker to `dist/server/` and a redirected Wrangler config to `dist/server/wrangler.json`, pointed to by `.wrangler/deploy/config.json`.
- `npm run preview` runs `wrangler dev --port ${PORT:-8787}`. Wrangler follows the redirect and serves the built Worker (`no_bundle: true`) in local workerd. Nothing is rebuilt.

## How the page is rendered

`output: 'server'` makes `/` render on demand in the Worker on every request; the build emits no HTML file. `src/pages/index.astro` composes the `.astro` layout, header, breadcrumb and footer with one Preact island for the toolbar and grid. Inside that island, `ProductGrid`, `ProductCard` and `Rating` are Preact components, because an island can only reorder children it renders itself. Preact renders them to HTML on the server, and Astro escapes text in both `.astro` and JSX expressions.

`products.json` and `styles.css` are imported from `../../shared` without copying. The layout imports `styles.css` normally. Astro inlines it as a `<style>` element in `<head>` because it is under the default `build.inlineStylesheets: 'auto'` limit of 4 kB. The CSS is re-minified on the way (lightningcss reorders some declarations); the rules are the same.

The response streams: Astro renders to a `ReadableStream` and the response arrives with `Transfer-Encoding: chunked`. Nothing in the page awaits, so in practice the chunks come out back to back.

## How interactivity is wired

- `CartCount` (header) and `ProductGrid` (toolbar and grid) are both `client:load` islands.
- They share cart state through a `nanostores` atom (`src/stores/cart.ts`), read with `useStore` from `@nanostores/preact`. Each "Add to cart" button calls `addToCart()`.
- Sorting is `useState` in `ProductGrid`. Cards are keyed by product id, so Preact moves the existing DOM nodes.
- Cost of the island approach: the 60 products are serialised into the island's `props` attribute, which makes the HTML about 78 kB against 44 kB for the Astro-only app. The client loads about 28 kB of uncompressed JS (Preact, hooks, signals, the renderer and the two islands).

## Did not work as documented, or surprised me

- The adapter enables KV-backed sessions by default. `session: false` turns them off, as documented. The adapter also adds an `IMAGES` (Cloudflare Images) binding by default; I left that default in place. Wrangler runs it in local mode, and the page uses no images.
- The Astro docs recommend `astro preview` for a workerd preview. I used `wrangler dev` instead, for three reasons:
  1. SPEC.md says to serve through Wrangler.
  2. `astro preview` runs workerd through `@cloudflare/vite-plugin`, which pins its own older miniflare beta and workerd (1.20261201.1), not the Wrangler 4.172.1 runtime.
  3. Astro 7 detected that an AI agent was running it, so it started the preview server in the background and returned at once (`astro preview stop` stops it). A benchmark harness would not expect that.
- `wrangler dev` has no flag to turn off its file watcher. It serves the prebuilt bundle and does no dev-mode transforms, but it still watches the config. This is a small deviation from SPEC.md's "no file watching".
- `shared/verify.mjs` could not import `playwright` with `NODE_PATH=$(npm root -g)`, because ESM ignores `NODE_PATH`. The global `playwright` in `/opt/node22` also cannot find `playwright-core`. I ran verify with a small `--import` resolve hook that maps `playwright` to `/opt/node-tools/node_modules/playwright/index.mjs`. Result: PASS.
- `npx astro check` wants to install `@astrojs/check`, so I did not run it. `tsc --noEmit` passes on the TypeScript files.
