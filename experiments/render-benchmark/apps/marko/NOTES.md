# Marko 6 app: notes

## Versions (from package-lock.json, 9 December 2026)

| Package | Version |
|---|---|
| marko | 6.5.6 (npm `latest`) |
| @marko/run | 0.11.21 (npm `latest`) |
| @marko/run-adapter-cloudflare | 0.1.1 (npm `latest`) |
| @marko/vite | 6.1.15 |
| @marko/compiler | 5.44.1 |
| @cloudflare/vite-plugin | 1.72.1 (pulled in by the adapter) |
| vite | 8.4.2 (rolldown 1.4.0) |
| wrangler | 4.172.1 at the top level, which serves `npm run preview` (workerd 1.20261207.1). The Vite plugin brings its own nested wrangler 4.171.0 (workerd 1.20261201.1), which only the build uses. |

## Commands

- `npm run build` runs `marko-run build`. It writes the Worker to `dist/ssr/index.mjs`, the merged Wrangler config to `dist/ssr/wrangler.json`, and browser assets to `dist/client/`. It also writes `.wrangler/deploy/config.json`, which points Wrangler at the emitted config.
- `npm run preview` runs `marko-run preview --port ${PORT:-8787}`. With the adapter installed, this does not rebuild. It runs `wrangler dev --config dist/ssr/wrangler.json --port <port>` on the build output, so the server is local workerd with no Vite and no dev-mode code. Marko Run's own default port is 3000, so the script passes `PORT`, or 8787 when `PORT` is unset. I checked both cases.

## Adapter path

I used the official adapter, `@marko/run-adapter-cloudflare`. It targets Workers rather than Pages: it wraps `@cloudflare/vite-plugin` on Vite's `ssr` environment, and Marko Run discovers it without any Vite config. Its default Worker entry passes each request to Marko Run's router and wraps the response in `heldOpen`, which keeps the Worker alive until the streamed body has flushed. Requests that match no route go to the `ASSETS` binding. No fallback was needed, and the app has no `vite.config`.

## How the page is rendered

- `src/routes/+page.marko` is the `GET /` route. Marko Run renders it inside `src/routes/+layout.marko` on every request. Nothing is prerendered: `dist/client` holds only the JS bundle and no HTML.
- The layout owns `<html>`, `<head>` and the footer. It imports `shared/styles.css?raw` and writes it with Marko's `<html-style>` tag. The plain `<style>` tag would not work here: in Marko 6, `<style>` content is extracted into a bundled CSS file.
- The page imports `shared/products.json` as a module. Both shared files are imported from `../../shared` by relative path; nothing is copied.
- Components live in `src/tags/` and are discovered by file name: `site-header`, `product-listing` (toolbar and grid), `product-card`, `star-rating` and `site-footer`. All text goes through `${}`, which Marko escapes.
- The response streams. Marko Run returns a `ReadableStream` body with `Transfer-Encoding: chunked` and no `Content-Length`, and Wrangler gzips it locally. The template has no `<await>`, so the whole page is produced in one synchronous pass; it arrives as one stream, not as separate flushes.

## How interactivity is wired

- **Cart.** `<let/cartCount=0>` lives in `+page.marko`, the nearest tag that contains both the header and the cards. The page passes `cartCount` down to `<site-header>`. It passes an `onAdd() { cartCount++ }` handler through `<product-listing>` to each `<product-card>`, whose button calls it.
- **Where the header lives.** The header is rendered by the page, not the layout. Marko Run renders the page as the layout's `input.content`, and Marko 6 has no context API to share state across that boundary. Putting the header in the page keeps the state in a common parent. The markup order still matches SPEC.md, because the layout writes the page's content before the footer.
- **Sorting.** `<product-listing>` holds `<let/order=null>` and a derived `<const/shownProducts>` built with `toSorted`. It renders the cards with `<for of=shownProducts by="id">`, so a click moves the existing card elements into the new order. The button label is derived from the next order. Nothing touches the DOM by hand.

## What JavaScript ships

- One module, `/assets/index-<hash>.js`: 9.1 kB minified, 4.5 kB gzipped. It holds Marko's resume runtime, the two click handlers, the sort logic, and the client code that can re-render a card. The page loads it with `<script async type="module">`.
- Marko 6 resumes rather than hydrates: it attaches to the server's DOM without rendering the page again. To do that, it needs the comment markers (`<!--M_...-->`) around every dynamic value in the HTML, and an inline `<script>` of about 21 kB at the end of `<body>`. That script holds the serialized scope state, including the whole products array, because the keyed `<for>` can render cards in the browser. The full HTML response is about 80 kB uncompressed.
- The build also emits a source map, which the assets binding serves at `/assets/index-<hash>.js.map`. I did not change any build setting to turn it off.

## Did not work as documented, or surprised me

- **`nodejs_compat` is added.** The adapter adds `compatibility_flags: ["nodejs_compat"]` to the emitted config whenever the project sets no flags. An empty `compatibility_flags` array does not prevent this. `compatibility_date` 2026-11-17 is carried through from `wrangler.jsonc`.
- **Wrangler's file watcher stays on.** `marko-run preview` runs `wrangler dev`, and Wrangler 4.172.1 has no option to turn off its file watcher. The code it serves is the production build, though, and nothing rebuilds it. Each `wrangler dev` also starts two `workerd` processes.
- **Two Wrangler versions.** The adapter's `@cloudflare/vite-plugin` installs its own Wrangler (4.171.0) next to the top-level one (4.172.1).
- **Verify needed a workaround.** `node ../../shared/verify.mjs` could not resolve `playwright`, and `NODE_PATH=$(npm root -g)` does not help, because Node's ESM resolver ignores `NODE_PATH`. I ran an unchanged copy of `verify.mjs` from a scratch directory whose `node_modules` is a symlink to the global root. It printed `PASS` on a custom `PORT` and on the default 8787.
