# Astro without a UI framework

## Versions (from package-lock.json)

| Package | Version |
|---|---|
| astro | 7.4.14 |
| @astrojs/cloudflare | 14.4.10 |
| wrangler | 4.172.1 (runs workerd 1.20261207.1) |
| vite | 8.4.2 |

Node 22.23.5. `compatibility_date` is 2026-11-17.

## Commands

- `npm run build` runs `astro build`. The adapter writes the Worker to `dist/server/` and a redirected Wrangler config to `dist/server/wrangler.json`, pointed to by `.wrangler/deploy/config.json`.
- `npm run preview` runs `wrangler dev --port ${PORT:-8787}`. Wrangler follows the redirect and serves the built Worker (`no_bundle: true`) in local workerd. Nothing is rebuilt.

## How the page is rendered

`output: 'server'` makes `/` render on demand in the Worker on every request; the build emits no HTML file. The whole page is `.astro` components: `Layout`, `Header`, `Breadcrumb`, `ProductGrid` (toolbar and grid), `ProductCard`, `Rating` and `Footer`. Astro escapes text in expressions.

`products.json` and `styles.css` are imported from `../../shared` without copying. The layout imports `styles.css` normally. Astro inlines it as a `<style>` element in `<head>` because it is under the default `build.inlineStylesheets: 'auto'` limit of 4 kB. The CSS is re-minified on the way (lightningcss reorders some declarations); the rules are the same.

The response streams: Astro renders to a `ReadableStream` and the response arrives with `Transfer-Encoding: chunked`. Nothing in the page awaits, so in practice the chunks come out back to back. The HTML is about 44 kB.

## How interactivity is wired

Two plain `<script>` blocks, which Astro bundles into module scripts (about 0.7 kB of JS in total):

- `ProductGrid.astro` holds one delegated click listener on `.grid`. A click on any `button.add` dispatches a `cart:add` event on `document`; disabled buttons dispatch no clicks. The same script sorts on the sort button: it sorts the card elements by `data-price` and appends them back to the grid, which moves them, then updates the button label.
- `Header.astro` owns the count. It listens for `cart:add` and updates `[data-testid=cart-count]`. The event name lives in `src/scripts/cart-events.ts`, so neither component reaches into the other's markup.

## Did not work as documented, or surprised me

- The adapter enables KV-backed sessions by default. `session: false` turns them off, as documented. The adapter also adds an `IMAGES` (Cloudflare Images) binding by default; I left that default in place. Wrangler runs it in local mode, and the page uses no images.
- The Astro docs recommend `astro preview` for a workerd preview. I used `wrangler dev` instead, for three reasons:
  1. SPEC.md says to serve through Wrangler.
  2. `astro preview` runs workerd through `@cloudflare/vite-plugin`, which pins its own older miniflare beta and workerd (1.20261201.1), not the Wrangler 4.172.1 runtime.
  3. Astro 7 detected that an AI agent was running it, so it started the preview server in the background and returned at once. A benchmark harness would not expect that.
- `wrangler dev` has no flag to turn off its file watcher. It serves the prebuilt bundle and does no dev-mode transforms, but it still watches the config. This is a small deviation from SPEC.md's "no file watching".
- Once, starting this preview on port 8803 at the same moment as the other app's preview failed with "Address already in use". The cause is unknown; other agents were running servers on this machine. The retry on port 8813 started cleanly.
- `shared/verify.mjs` could not import `playwright` with `NODE_PATH=$(npm root -g)`, because ESM ignores `NODE_PATH`. I ran it with a small `--import` resolve hook that maps `playwright` to `/opt/node-tools/node_modules/playwright/index.mjs`. Result: PASS.
