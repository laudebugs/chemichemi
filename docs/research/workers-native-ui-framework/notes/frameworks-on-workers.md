# Existing web frameworks on Cloudflare Workers: integration, performance, and tuning (as of 9 December 2026)

Research notes for the report writer. Every finding carries its source URL and, where the source gives one, a date. Most pages were read through a fetch tool that summarises the page; the Workers limits page, the Cloudflare framework guides, and the changelog entries were read as raw Markdown. Anything I could not confirm from a primary source is listed under Gaps, not under Cited Findings.

Three facts in the brief turned out to be out of date, and the report should correct them:

1. The 3 MB (Free) / 10 MB (Paid) compressed Worker size limits were removed on 4 September 2026. The limit is now 64 MiB uncompressed on all plans.
2. Astro's current major version is 7 (released 22 June 2026; 7.4 on 15 October 2026), not 6.
3. Cloudflare's docs now recommend vinext, not OpenNext, as the default way to run Next.js on Workers, and React Router's current major is v8.

## 1. Cloudflare's own framework strategy 2025-2026 (Vite plugin, Astro acquisition, vinext, OpenNext, RedwoodSDK, TanStack Start, React Router / Remix 3, Hono, SvelteKit, Nuxt/Nitro, others)

### Takeaway
Cloudflare's strategy is "Vite plus workerd everywhere": one Vite plugin runs server code inside the real Workers runtime in dev, preview, and (for Astro) prerender, and Cloudflare has bought or rebuilt the frameworks it cares about most (Astro team acquired January 2026; Next.js API reimplemented as vinext, declared 1.0 in September 2026). OpenNext is now the fallback path, and Workers Cache (July 2026) is the new shared caching layer that frameworks plug into.

### Cited Findings

**Cloudflare Vite plugin**
- Cloudflare Vite plugin 1.0 was announced 8 April 2025. It uses Vite's Environment API (experimental in Vite 6) so Worker code runs in workerd during `vite dev`; `vite preview` runs the build in workerd; `wrangler deploy` deploys the Vite build without re-bundling. React Router v7 was the first full-stack framework supported and "the first in a series". — [Cloudflare blog, 2025-04-08](https://blog.cloudflare.com/introducing-the-cloudflare-vite-plugin)
- The current docs list official SSR support for TanStack Start and React Router v8, plus SPAs, static sites, standalone and multi-Worker apps. v1 is stable; a v2 beta is documented separately. The docs warn that Miniflare/workerd local dev is not a hardened sandbox. — [Cloudflare Vite plugin docs](https://developers.cloudflare.com/workers/vite-plugin/)
- With the Vite plugin, Rolldown emits an entry module plus code-split chunks (for example from dynamic imports), and that module graph is uploaded as-is; plain Wrangler bundles nearly everything into one module with esbuild. — [Cloudflare blog, 2026-09-09](https://blog.cloudflare.com/workers-module-registry-nodejs/)
- The Workers framework guides list (main group) React + Vite, Astro, EmDash, React Router, Remix 3, Next.js, OpenNext adapter, Vue, RedwoodSDK, TanStack Start, Microfrontends, SvelteKit, Vike, Foldkit, fate; and (more frameworks) Analog, Angular, Docusaurus, Gatsby, Hono, Nuxt, Qwik, Solid, Waku. — [Workers framework guides](https://developers.cloudflare.com/workers/framework-guides/web-apps/)
- `wrangler deploy` in a project with no Wrangler config auto-detects the framework and generates config (documented for Astro, React Router, TanStack Start, Nuxt, SolidStart, Waku, Analog, Angular). — [Astro guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/); [React Router guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/)

**Astro acquisition (verified)**
- Announced 16 January 2026 by Fred Schott and Brendan Irvine-Broque: The Astro Technology Company joins Cloudflare; all full-time Astro employees became Cloudflare employees and keep working on Astro. Astro stays MIT-licensed, open to contributions, with a public roadmap and open governance, and stays deployable on any platform. Cloudflare continues the Astro Ecosystem Fund with Webflow, Netlify, Wix, Sentry, Stainless. No financial terms disclosed. — [Cloudflare blog, 2026-01-16](https://blog.cloudflare.com/astro-joins-cloudflare/); [Cloudflare press release, 2026-01-16](https://www.cloudflare.com/press/press-releases/2026/cloudflare-acquires-astro-to-accelerate-the-future-of-high-performance-web-development/); [Astro blog](https://astro.build/blog/joining-cloudflare/)
- Before the acquisition, on 23 September 2025, Cloudflare announced financial sponsorship of Astro (with Webflow) and TanStack (with Netlify); no amounts given. Cloudflare runs developers.cloudflare.com on Astro. — [Cloudflare blog, 2025-09-23](https://blog.cloudflare.com/cloudflare-astro-tanstack/)
- EmDash, an open-source CMS for Astro that runs on Workers with D1 (content), R2 (media), KV (`SESSION`), Images (`IMAGES`) and Static Assets (`ASSETS`), has its own Workers framework guide. — [EmDash guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/emdash/)

**vinext (verified, with a maturity conflict)**
- Launched 24 February 2026 as an experiment: a Vite plugin that reimplements the Next.js API surface ("not a wrapper around Next.js and Turbopack output"), built by one engineer directing AI in under a week (first commit 13 February) for about $1,100 in Claude API tokens over 800+ OpenCode sessions; 1,700+ Vitest tests and 380 Playwright tests; 94% of the Next.js 16 API surface. It was described as experimental and "not yet … battle-tested with any meaningful traffic at scale". — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext)
- Launch benchmarks (33-route App Router app; build and bundling only, not serving): production build 7.38 s for Next.js 16.1.6 (Turbopack) vs 4.64 s vinext on Vite 7/Rollup (1.6x) vs 1.67 s on Vite 8/Rolldown (4.4x); gzipped client bundle 168.9 KB Next.js vs 74.0 KB (Rollup) / 72.9 KB (Rolldown), 56-57% smaller. Cloudflare's caveats: type checking and ESLint disabled in the Next build, `force-dynamic` used, single fixture, "directional, not definitive". — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext)
- vinext's continuously updated benchmark page shows a much smaller gap on 8 December 2026 (commit 171bc6d): production build median 4.40 s Next.js vs 3.41 s vinext; dev cold start 2.39 s Next.js vs 2.96 s vinext (small app) and 27.07 s vs 22.59 s (large Pages Router app); gzipped client bundle 185.6 KB Next.js vs 158.2 KB vinext; vinext server bundle 270.1 KB gzip, RSC entry closure 156.6 KB gzip. No runtime (req/s, SSR latency) numbers are published. — [vinext benchmarks, 2026-12-08](https://vinext.dev/benchmarks)
- "Vinext 1.0" was announced 28 September 2026 by James Anderson and Matt "TK" Taylor: it "graduates from an AI experiment to a production-ready framework", claims test compatibility that "now surpasses 99%" for the most requested features (excluding Cache Components), runs the Next.js end-to-end suite nightly, supports App and Pages Router, RSC, Server Actions, middleware, ISR with path/tag invalidation, `output: "export"`, tracing, and deploys with `npx @vinext/cloudflare deploy --warm-cache`. It names Netlify and AWS Lambda as other targets. `"use cache"` / Cache Components support is limited. The post contains no performance numbers. — [Cloudflare blog, 2026-09-28](https://blog.cloudflare.com/vinext-nextjs-on-vite/)
- Conflict: Cloudflare's own Next.js guide (dateModified 2026-11-05) says "vinext is in beta" and tells users to run `npx vinext check` first, while also saying "Cloudflare recommends vinext as the default way to run Next.js applications on Cloudflare Workers". The GitHub README says "Under active development" and "not yet a drop-in replacement for every application or production workload" and still cites ~94% API coverage. — [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/); [vinext README](https://github.com/cloudflare/vinext); contradicts the "production-ready" wording in [Vinext 1.0 post](https://blog.cloudflare.com/vinext-nextjs-on-vite/)
- Architecture: vinext resolves `next/*` imports to shims, generates virtual entries for RSC, SSR, and browser environments, uses `@vitejs/plugin-rsc` for App Router, and uses `@cloudflare/vite-plugin` to run the RSC environment in workerd with `ssr` as a child environment. Cache is pluggable (default in-memory; Cloudflare adapters `kvDataAdapter()`, `workersCacheCdnAdapter()`, `staticAssetsAdapter()`, `responseStoreAdapter()`). — [vinext README](https://github.com/cloudflare/vinext)
- Traffic-aware Pre-Rendering (TPR): at deploy time vinext queries zone analytics and pre-renders/pre-warms only the pages that get most traffic (README default: routes covering 90% of traffic; needs a custom domain). In 1.0 this became cache warming: a new Worker version is deployed at 0% traffic, pages are requested from it, then the deployment is promoted. — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext); [Cloudflare blog, 2026-09-28](https://blog.cloudflare.com/vinext-nextjs-on-vite/); [vinext README](https://github.com/cloudflare/vinext)
- Known vinext limits: Cache Components and Partial Prerendering incomplete; no build-time image or font optimisation; native modules (sharp, resvg, satori, lightningcss) cannot load in Workers; `runtime = "edge"` and `preferredRegion` are ignored. — [vinext README](https://github.com/cloudflare/vinext)
- Named production user at launch: National Design Studio (CIO.gov beta site). — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext)

**OpenNext (`@opennextjs/cloudflare`)**
- Cloudflare's docs now position OpenNext for when "you maintain an existing OpenNext application that cannot yet migrate to vinext because of a compatibility gap". — [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)
- Cloudflare's rationale for vinext over OpenNext: adapting Next's build output "works, but quickly runs into limitations and becomes a game of whack-a-mole". — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext)
- OpenNext supports all Next.js 16 minors and the latest Next.js 15 minor; apps should use the Node.js runtime, not the Edge runtime; it lists PPR, ISR, `after`, `'use cache'`, Turbopack, and experimental Node middleware (`proxy.ts`, since 1.20.3) as supported; Windows is not fully supported. — [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare)

**RedwoodSDK (rwsdk)**
- RedwoodSDK 1.0 shipped 11 March 2026 (1.0 beta 8 October 2025). It is a Vite plugin for Cloudflare only, giving SSR, React Server Components, Server Functions and realtime. Principles: no code generation or file-name magic, composability over configuration, native Web APIs (`fetch`, `Request`, `Response`, `URL`). No performance numbers are published. — [rwsdk blog, 2026-03-11](https://rwsdk.com/blog/redwood-v1-getting-out-of-the-weeds); [rwsdk docs](https://docs.rwsdk.com/); [Cloudflare RedwoodSDK guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/redwoodsdk/)

**TanStack Start**
- TanStack announced Cloudflare as a partner on 8 September 2025. Cloudflare's guide configures Start with `cloudflare({ viteEnvironment: { name: "ssr" } })` plus `tanstackStart()`, and `main: "@tanstack/react-start/server-entry"`; a custom server entry can export Durable Objects, Workflows, and `queue`/cron handlers. Rsbuild-based Start projects are not supported. Any other deployment adapter such as `nitro()` must be removed. — [TanStack blog, 2025-09-08](https://tanstack.com/blog/cloudflare-partnership); [Cloudflare TanStack Start guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)

**React Router v7/v8 and Remix 3**
- React Router v8 was released 17 June 2026: ESM-only, minimum Node 22.22.0, React 19.2.7, Vite 7; the Vite Environment API and middleware flags became defaults; the built-in Cloudflare dev proxy (`@react-router/dev/vite/cloudflare`) was removed in favour of `@cloudflare/vite-plugin`; RSC support is "still in progress and unstable". — [Remix blog, 2026-06-17](https://remix.run/blog/react-router-v8)
- On Workers: `ssr: true` is the scaffold default; SPA mode is not supported with the Cloudflare Vite plugin; prerendering works in v8 (in v7 it needs 7.13.1+ with `future.unstable_previewServerPrerendering`). Generated config: `main: build/server/index.js`, `assets.directory: build/client`. — [Cloudflare React Router guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/)
- Remix 3 is a separate, non-React framework (beta at v8 launch). Cloudflare's Remix 3 guide uses `remix` 3.2.0, Vite+ 1.6.0, the third-party Pitlane Remix Vite plugin, `@cloudflare/vite-plugin` 2.0.0-beta, and the new `cf` CLI with a `cloudflare.config.ts`. — [Remix blog, 2026-06-17](https://remix.run/blog/react-router-v8); [Cloudflare Remix 3 guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/remix/)

**Hono**
- Hono's docs claim the `hono/tiny` preset is "under 14kB" minified (vs 572 KB for Express), zero dependencies, Web Standards only; RegExpRouter builds one large regex before dispatch; Cloudflare D1 and Workers KV use Hono for internal API servers. — [Hono docs](https://hono.dev/docs/)
- Cloudflare's Hono guide scaffolds a Hono API Worker plus a React SPA served by Static Assets with `not_found_handling: single-page-application`, so SPA routes never invoke the Worker. — [Cloudflare Hono guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/hono/)
- Hono's JSX supports streaming: `renderToReadableStream` and `Suspense` from `hono/jsx/streaming`. — [Hono JSX guide](https://hono.dev/guides/jsx)

**SvelteKit, Nuxt/Nitro, and the rest**
- SvelteKit `adapter-cloudflare` builds for Workers Static Assets (`adapter-cloudflare-workers` is deprecated). Bindings come from `import { env } from 'cloudflare:workers'`; `vite preview` runs the built Worker in workerd; adapter options are `persistState`, `remoteBindings`, `worker` (set `false` for assets only). Durable Objects and Workflows that need exported classes are not currently supported. `_headers`/`_redirects` affect static assets only. — [SvelteKit adapter-cloudflare docs](https://svelte.dev/docs/kit/adapter-cloudflare)
- Nitro: `cloudflare_module` is the recommended preset (`cloudflare_durable` deprecated, `cloudflare_pages` kept for Pages). Nitro enables `nodejs_compat`, generates the Wrangler `main`, emulates bindings in dev via Miniflare, and exposes `cloudflare:scheduled`, `:queue`, `:email`, `:tail`, `:trace` hooks; Durable Object / Workflow / `WorkerEntrypoint` classes are exported from `server.ts`. — [Nitro Cloudflare docs](https://nitro.build/deploy/providers/cloudflare)
- Nuxt, SolidStart and Analog deploy the Nitro output (`main: .output/server/index.mjs`, `assets: .output/public`). SolidStart on Workers is "currently in beta". Waku generates `main: dist/worker.js`, `assets: dist/public`, with `nodejs_compat`. Angular auto-config generates assets only (`dist/browser`). Qwik's guide (dateModified 2026-04-23) still points to Qwik's Cloudflare Pages docs for bindings. — [Solid guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/solid/); [Nuxt guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/nuxt/); [Analog guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/analog/); [Waku guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/waku/); [Angular guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/angular/); [Qwik guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/qwik/)

**Workers Cache (new platform piece frameworks build on)**
- Announced 6 July 2026: a tiered cache in front of the Worker, enabled with `"cache": { "enabled": true }` in Wrangler config and driven by standard `Cache-Control` (including `stale-while-revalidate`), `Cache-Tag`, and `Vary`. On a fresh hit the Worker does not run and no CPU time is billed (the request is still billed). The Worker can purge with `ctx.cache.purge({ tags })`. It is per entrypoint, needs no zone config, works on workers.dev and previews, and is on all plans. Astro integrates through `cacheCloudflare`; TanStack Start and Next.js (via vinext) integration was "in progress". — [Cloudflare blog, 2026-07-06](https://blog.cloudflare.com/workers-cache/)

### Inferences
- Cloudflare is concentrating first-party effort on four stacks: Astro (owned), Next-compatible vinext (owned), React Router and TanStack Start (first-class Vite-plugin targets). Everything else rides on Nitro or a community adapter. A team that optimises Astro or a Vite-plugin React framework is aligned with where Cloudflare is investing; a new framework competes with that investment.
- The Vite plugin plus workerd-in-dev, auto-configuration, and Workers Cache are now table stakes. A Workers-native framework has to differentiate above that layer (rendering cost, payload size, caching model), not on dev/prod parity.
- vinext's headline launch numbers (4.4x build, 57% smaller client bundle) have shrunk to roughly 1.3x build and 15% smaller bundle on the project's own December 2026 dashboard. The launch figures should not be quoted as current.

### Gaps
- I could not confirm from a primary source that Hono's author is a Cloudflare employee, and I found no HonoX documentation or benchmarks in this pass.
- No sources found for Fresh or Marko Run on Workers; Cloudflare's guide list does not include either.
- TanStack Start's 1.0 date: a Cloudflare explainer page reportedly gives 13 October 2026, but I only saw this in a search summary and could not verify it.
- RedwoodSDK's internals (own RSC integration vs `@vitejs/plugin-rsc`, realtime via Durable Objects) were not confirmed from the pages I could read; the npm version seen in search results (1.5.7) is unverified.
- The SvelteKit docs page referred to `cloudflare.config.ts` and `cf deploy` replacing `wrangler.jsonc` and `wrangler deploy`; this matches the Remix 3 guide's use of the `cf` CLI, but I did not find a Cloudflare announcement explaining the `cf` CLI's status relative to Wrangler.

## 2. Astro on Cloudflare (Astro 5, 6, 7; `@astrojs/cloudflare`; server islands; sessions; prerender vs on-demand; assets; images; caching)

### Takeaway
Astro is the best-supported framework on Workers: since Astro 6 (10 March 2026) the adapter runs workerd in dev, prerender, and production, and Astro 7 (22 June 2026) made a ~2.4x faster rendering engine and route caching stable, with an experimental provider that maps route caching onto Workers Cache. The fastest configuration is prerender-by-default, on-demand only where needed, cache on-demand routes through Workers Cache, and keep per-user parts in server islands.

### Cited Findings

**Versions and timeline**
- Astro 6.0 was released 10 March 2026: "The rebuilt `@astrojs/cloudflare` adapter now runs `workerd` at every stage: development, prerendering, and production"; dev server built on the Vite Environment API; Live Content Collections stable; CSP stable; built-in Fonts API; experimental Rust compiler; experimental queued rendering "with early benchmarks showing up to 2x faster rendering"; experimental route caching; requires Node 22+, Vite 7, Zod 4. — [Astro 6 blog, 2026-03-10](https://astro.build/blog/astro-6)
- Astro 7.0 was released 22 June 2026: Vite 8 with Rolldown; the Rust `.astro` compiler replaces the Go one; Rust Markdown/MDX processor (Sätteri) is the default; queued rendering is stable and the default engine, claimed "~2.4× faster" mainly on expression-dense pages; route caching is stable; Advanced Routing via a `src/fetch.ts` entrypoint compatible with the Hono API; experimental `cacheCloudflare()` CDN cache provider. Builds are "15–61%" faster; developers.cloudflare.com (8,431 pages) went from 386.89 s to 261.94 s, astro.build (~308 pages) from 62.70 s to 24.24 s (MacBook Pro M4 Pro, 48 GB). — [Astro 7 blog, 2026-06-22](https://astro.build/blog/astro-7/)
- Astro 7.4 (15 October 2026): `astro build --timings`; separate `build` and `runtime` image services; experimental `parallelPrerender` (Node worker threads), which has no effect with `@astrojs/cloudflare` because that adapter provides its own prerendering. — [Astro 7.4 blog, 2026-10-15](https://astro.build/blog/astro-740/)
- Astro 7.3 (3 September 2026) added a Cloudflare custom-worker `finalize()` helper; 7.2 (6 August 2026) added experimental incremental static builds. — [Astro blog index](https://astro.build/blog/)

**Adapter behaviour (docs show adapter v14.4.10)**
- `astro dev` and `astro preview` run on workerd through the Cloudflare Vite plugin. Pass-through plugin options: `auxiliaryWorkers`, `configPath`, `inspectorPort`, `persistState`, `remoteBindings`. Cloudflare Pages is no longer supported; migrate to Workers. Wrangler config is optional for simple projects; `main` is `@astrojs/cloudflare/entrypoints/server`. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- Bindings: `import { env } from 'cloudflare:workers'` (or `astro:env`); `Astro.locals.runtime` was removed. The `cf` object is on `Astro.request.cf`; `waitUntil()` is on `Astro.locals.cfContext`. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- `prerenderEnvironment` defaults to `'workerd'` (added 13.1.0); set `'node'` if prerendered pages need Node-only packages. CommonJS is not supported in workerd; problem packages must be pre-compiled via `optimizeDeps.include`. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- `imageService` default is `'cloudflare-binding'` (Images binding `IMAGES`); other values are `'passthrough'`, `'cloudflare'`, `'compile'`, `'custom'`, or an object such as `{ build: 'compile', runtime: 'cloudflare-binding' }`. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- Sessions use Workers KV with binding `SESSION` (configurable through `sessionKVBindingName`), auto-provisioned on deploy. KV writes are eventually consistent, with propagation of up to 60 seconds. `session: false` skips the binding and removes the session runtime from the bundle. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- Static assets: requests that match a file are served by Static Assets and never reach the Worker; hashed filenames get long cache headers by default; `_headers` and `_redirects` in `public/` apply to static assets only. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- Custom entrypoints: import `handle` from `@astrojs/cloudflare/handler` and export a standard Worker object, plus Durable Object or queue handlers. Advanced routing (13.6.0+) exposes `cf` and `finalize` from `@astrojs/cloudflare/fetch` and a `cf()` middleware from `@astrojs/cloudflare/hono`. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- A fully prerendered Astro site needs no Worker at all: Wrangler config with only `assets.directory: ./dist` and no `main`. — [Cloudflare Astro guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)
- Requests to static assets are free and unlimited; only Worker invocations are billed. — [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

**Route caching and Workers Cache**
- Route caching (stable in 7.0): `Astro.cache.set({ maxAge: 120, swr: 60, tags: ['home'] })`, config-level `routeRules`, `cache.invalidate({ tags })` or `{ path }` (exact path only). Providers: built-in `memoryCache()`; experimental CDN providers that must be enabled manually. `cacheCloudflare()` from `@astrojs/cloudflare/cache` (adapter 14.0.0+) sets `Cloudflare-CDN-Cache-Control` and `Cache-Tag`, enables Workers Cache, and supports tag and path invalidation. Caching is inactive in dev. — [Astro caching docs](https://docs.astro.build/en/guides/caching/)
- Cloudflare's Workers Cache post shows Astro `routeRules` such as `"/products/*"` with `maxAge: 300, swr: 3600`. — [Cloudflare blog, 2026-07-06](https://blog.cloudflare.com/workers-cache/)

**Server islands**
- `server:defer` splits a component into its own route; the page ships a fallback plus a script that fetches `/_server-islands/*` and swaps in the HTML. Props are encrypted and sent in a GET query string, which allows `Cache-Control` caching; if the URL would exceed 2048 bytes Astro switches to POST, which browsers do not cache. Rolling deploys need a fixed `ASTRO_KEY`. — [Astro server islands docs](https://docs.astro.build/en/guides/server-islands/)

**Build-side tuning evidence**
- In Astro's own 7.4 example, 80.6% of a build was page generation; replacing sequential fetches in a component with `Promise.all()` cut page generation from 2.10 s to 1.13 s. — [Astro 7.4 blog, 2026-10-15](https://astro.build/blog/astro-740/)

### Inferences
- Best-practice Astro-on-Workers config for TTFB, assembled from the findings above (my synthesis, not a single source): (1) prerender everything that can be prerendered so Static Assets serves it without invoking the Worker; (2) for on-demand routes enable `cacheCloudflare()` and set `maxAge`/`swr`/`tags` through `routeRules`; (3) move personalised fragments to server islands with small props so the island GET stays cacheable and the shell stays cacheable; (4) set `session: false` if sessions are unused; (5) upgrade to Astro 7 for queued rendering; (6) keep `prerenderEnvironment: 'workerd'` unless a Node-only dependency forces `'node'`; (7) fetch data in parallel inside components.
- A server island costs a second round trip and a client script. It improves cacheability, not the latency of the personalised part itself.
- The KV-backed session store's up-to-60-second propagation makes it unsuitable for read-your-own-write flows across locations.

### Gaps
- I found no published measurement of Astro SSR on Workers (CPU ms per render, req/s, TTFB). The "~2.4x" queued-rendering claim comes from Astro without a Workers-specific run. A search for Astro-on-Cloudflare TTFB issues returned nothing specific; I could not query GitHub issues directly (GitHub API access was not enabled for those repositories in this session).
- I did not find Astro 5-specific Cloudflare material worth citing; Astro 5's `Astro.locals.runtime` and Pages support are documented only as removed in the current adapter docs.
- Whether on-demand Astro responses stream by default on Workers, and whether any Astro middleware buffers them, was not confirmed.

## 3. React on Workers (react-dom/server entry, CPU cost, RSC, and Cloudflare's October 2025 findings)

### Takeaway
React SSR on Workers goes through the Web Streams build (`renderToReadableStream`), and the measurable costs Cloudflare found were not React's render itself but everything around it: dev-mode React when `NODE_ENV` is unset, stream adapter layers and buffer copies, value streams with a high-water mark of 1, garbage collection, and `JSON.parse` revivers. RSC adds serialisation cost on top; one unresolved React issue reports an 11x throughput drop for RSC SSR versus plain `renderToPipeableStream`.

### Cited Findings
- React's docs say `renderToPipeableStream` is Node-specific and that environments with Web Streams, "like Deno and modern edge runtimes", should use `renderToReadableStream`. — [React docs](https://react.dev/reference/react-dom/server/renderToPipeableStream)
- Cloudflare's post (Kenton Varda, 14 October 2025) responded to Theo Browne's 4 October 2025 benchmark, in which Workers was up to 3.5x slower than Node.js on Vercel. Findings relevant to React: — [Cloudflare blog, 2025-10-14](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
  - The React SSR benchmark used low-level React APIs with `NODE_ENV` unset, so React ran in its slower development mode on Workers. Cloudflare is considering setting it automatically.
  - Next.js and React were written for Node byte streams; converting through adapter layers to Web Streams caused double buffering. Suggested fix: `ReadableStream.from(chunks)`.
  - A default `ReadableStream` is a value stream with `highWaterMark` 1, so each enqueued chunk is a separate read. Using `type: 'bytes'` with `highWaterMark: 4096` lets the runtime coalesce chunks. The rendering pipeline "should ideally" use byte streams and respect back-pressure.
  - In the OpenNext path, garbage collection took 10-25% of request time; one `pipeThrough()` created up to 50 buffers of 2,048 bytes; the adapter copied every streamed chunk; `getBody().length` concatenated all buffers just to read a length.
  - `JSON.parse()` with a reviver ran "well over 100,000 times" per request in the Next.js benchmark; Cloudflare upstreamed a V8 patch making reviver parsing roughly 33% faster (V8 14.3 / Chrome 143).
  - The dominant cause of the measured gap was scheduling: a burst of CPU-heavy requests queued behind one isolate. That inflated latency but was not billed as CPU time. Fixed globally.
  - Removing 2017-era manual V8 young-generation tuning gave about a 25% boost.
  - After fixes, Workers was "on par with Vercel in every benchmark case except the one based on Next.js".
- Vercel (18 February 2026) reported Web Streams "kept showing up in the flamegraphs" of Next.js server rendering. On Node.js v22 with 1 KB chunks: `pipeThrough` 630 MB/s native Web Streams vs 7,900 MB/s Node streams; three chained transforms 300 MB/s native vs 2,900 MB/s with their `fast-webstreams`; the React Flight pattern (`type: 'bytes'`, start + enqueue) about 110 MB/s native vs about 1,600 MB/s (14.6x). Each native `reader.read()` allocates a request object, a Promise, and a result object even when data is buffered. These are Node measurements, not workerd. — [Vercel blog, 2026-02-18](https://vercel.com/blog/we-ralph-wiggumed-webstreams-to-make-them-10x-faster)
- React issue #34727 (opened 3 October 2025; closed as stale 12 January 2026 with no maintainer response): rendering 10,000 `<li>` on Node 22 with React 19.1.1 and Parcel using `react-dom/server.edge` and `react-server-dom-parcel/server.edge`, throughput fell from 329 req/s with `renderToPipeableStream` to 29 req/s with RSC SSR, and to 104 req/s for Flight-only requests; profiles showed most time in JSON serialisation and HTML rendering. Single unreviewed report. — [facebook/react#34727](https://github.com/facebook/react/issues/34727)
- RSC options on Workers: vinext and (per Cloudflare's guide) Next.js via "Vite's React Server Components support"; RedwoodSDK (RSC by default); Waku (RSC optional); React Router v8 (RSC unstable). The vinext team called `@vitejs/plugin-rsc` "still early" in February 2026. — [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/); [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext); [Cloudflare Waku guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/waku/); [Remix blog, 2026-06-17](https://remix.run/blog/react-router-v8)
- vinext's RSC entry closure was 156.6 KB gzip and its server bundle 270.1 KB gzip for a 33-route app on 8 December 2026. — [vinext benchmarks](https://vinext.dev/benchmarks)
- Cloudflare states the average Worker uses about 2.2 ms CPU per request and that workloads doing authentication, server-side rendering, or large-payload parsing "typically use 10-20 ms". The Free plan CPU limit is 10 ms per HTTP request. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

### Inferences
- Cloudflare's own figure of 10-20 ms CPU for SSR against a 10 ms Free-plan CPU limit means React SSR of a non-trivial page is at or over the Free limit. A Workers-native framework that renders a page in low single-digit milliseconds would be usable on Free and several times cheaper on Paid; this is a concrete, checkable target.
- The stream findings point to a design rule: render to a byte stream directly, with a multi-kilobyte high-water mark, and avoid `pipeThrough`/`TransformStream` chains per request. Any middleware that wraps the body in another transform re-introduces the per-chunk promise cost.
- RSC's double work (Flight serialise, then Fizz render, then embed the Flight payload in HTML) is a structural cost a non-RSC or HTML-first framework avoids. The only number I found is one unreviewed issue, so treat the size of that cost as unproven.

### Gaps
- I could not verify which export condition each framework resolves on workerd (`react-dom/server.edge` vs `.browser`); no source read in this pass states it for the Cloudflare Vite plugin.
- No primary measurement of React SSR CPU milliseconds per render on Workers was found beyond Cloudflare's "10-20 ms" range for SSR-type workloads.
- No workerd-specific Web Streams throughput numbers were found; Vercel's numbers are for Node's implementation.

## 4. Benchmarks of SSR on Workers or edge runtimes by framework

### Takeaway
The only cross-framework Workers numbers are from Theo Browne's October 2025 CPU-bound benchmark and its vendor reruns; they measure platform scheduling as much as framework cost, and they disagree with each other. I found no independent 2026 measurement of per-framework SSR cost on Workers, so a team making this decision has to run its own.

### Cited Findings
- Vercel's rerun of Theo's benchmark (9 October 2025, before Cloudflare's fixes; 100 iterations; Vercel on 2 vCPU / 4 GB, Workers on shared CPU / 128 MB), mean response time in seconds, Fluid vs Cloudflare: Next.js 0.534 vs 1.895 (3.55x); React SSR 0.138 vs 0.476 (3.45x); SvelteKit 0.113 vs 0.292 (2.59x); math 0.702 vs 1.469 (2.09x); vanilla JS 0.208 vs 0.220 (1.06x). — [Vercel blog, 2025-10-09](https://vercel.com/blog/fluid-compute-benchmark-results)
- Cloudflare's response (14 October 2025): most of the disparity "was an artifact of the specific benchmark methodology"; "the benchmark was not really measuring CPU time". Methodology issues: client on a laptop in San Francisco next to Vercel's sfo1; 2 vCPU vs single-threaded workloads; the Cloudflare Next.js variant lacked `force-dynamic`, so OpenNext buffered the whole cacheable response before the first byte while the client measured TTFB; responses were 2-15 MB. — [Cloudflare blog, 2025-10-14](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Railway's fork of the same benchmark (20 October 2025, after Cloudflare's fixes; 400 requests at 20 concurrency from EC2 us-west-1), latency in ms, Cloudflare vs Vercel: Next.js 1274 vs 1089; React SSR 163 vs 168; SvelteKit 314 vs 367; math 550 vs 685; vanilla JS 1809 vs 1865. Vendor-authored (Railway also benchmarks itself). — [Railway via DEV, 2025-11-13](https://dev.to/sarah-railway/server-rendering-benchmarks-railway-vs-cloudflare-vs-vercel-371k); [Railway blog](https://blog.railway.com/p/server-rendering-benchmarks-railway-vs-cloudflare-vs-vercel)
- TanStack Start SSR throughput (17 March 2026; Node.js v24.12.0 on an M3 Max, not Workers; autocannon 100 connections for 30 s): 427 req/s to 2,357 req/s (5.5x), average latency 424 ms to 43 ms, across 20+ PRs from v1.154.4 to v1.157.18. Causes fixed: `new URL()` on every link, client-style store subscriptions during SSR (`useRouterState`), generic path parsing, and `delete` on hot objects. Matteo Collina's independent rerun measured 477 to 1,041 req/s. — [TanStack blog, 2026-03-17](https://tanstack.com/blog/tanstack-start-5x-ssr-throughput)
- Hono router micro-benchmark on Cloudflare Workers (undated, M1 Pro): Hono 402,820 ops/s; sunder 297,036; itty-router 212,598; worktop 197,345. This measures routing only, not rendering. — [Hono benchmarks](https://hono.dev/docs/concepts/benchmarks)
- Static-generation benchmark (Viktor Lázár, May 2026, Node, author maintains one of the entries), 100,000 pages: Astro 22.6 s / 47 MiB output; `@lazarv/react-server` 26.1 s / 83 MiB; TanStack Start 36.9 s / 172 MiB; Gatsby 62.1 s; Next.js 16 264.5 s / 1.84 GiB, and Next.js failed at 200,000+ pages. — [DEV, 2026-05](https://dev.to/lazarv/time-to-yield-20m8)
- Cold starts: after Worker sharding (26 September 2025), Cloudflare reported the enterprise warm-request rate rose from 99.9% to 99.99% (cold starts from 0.1% to 0.01% of requests). The post says cold starts for complex applications "began to lose the TLS handshake race" as script-size and startup-CPU limits grew. — [Cloudflare blog, 2025-09-26](https://blog.cloudflare.com/eliminating-cold-starts-2-shard-and-conquer/)

### Inferences
- The post-fix Railway numbers put Workers level with or ahead of Vercel for React SSR and SvelteKit and about 17% behind for Next.js. That fits Cloudflare's claim that the remaining gap was in the Next.js adapter path, and it explains the move to vinext.
- TanStack's 5.5x gain came entirely from removing client-oriented work (URL parsing, reactivity, memoisation) from the server path. Mature React frameworks still carry this kind of overhead; a server-first design avoids it by construction.
- Astro's output being 2-40x smaller than the React frameworks at 100,000 pages is the best available proxy for bytes-on-the-wire differences, though it is a build benchmark.

### Gaps
- No independent 2026 benchmark of framework SSR on Workers (req/s, CPU ms per render, TTFB) was found. A search surfaced a dev.to table with framework req/s figures citing unreleased versions ("SvelteKit 6", "Remix 4"); I treated it as unreliable and excluded it.
- I could not read Theo Browne's benchmark repository or follow-up directly (GitHub API access not enabled; his follow-up appeared only in secondary recaps saying performance and stability had improved). The original 4 October 2025 numbers above are as reproduced by Vercel.
- No published cold-start-by-bundle-size measurement for Workers was found. A Valibot blog post (26 May 2026) used bundle size as a proxy and explicitly did not measure cold start latency. — [Valibot blog](https://valibot.dev/blog/dependency-size-and-cold-starts/)

## 5. Bundle size on Workers (limits, typical sizes, startup, code-splitting, lazy loading)

### Takeaway
Size is no longer a deploy blocker (64 MiB uncompressed on all plans since 4 September 2026), so the constraint that remains is startup: 1 second to parse and run global scope, and cold-start latency that grows with bundle size. Module evaluation is eager by default; lazy per-module compilation exists only behind the opt-in `new_module_registry` flag.

### Cited Findings
- Worker size limit: 64 MiB uncompressed on Free and Paid; "There is no compressed size limit. Only the uncompressed bundle size counts." — [Workers limits, dateModified 2026-11-25](https://developers.cloudflare.com/workers/platform/limits/)
- Changed 4 September 2026: previously deploys over 3 MB (Free) or 10 MB (Paid) compressed were rejected. — [Cloudflare changelog, 2026-09-04](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/)
- Conflict: the OpenNext docs still state 3 MiB (Free) / 10 MiB (Paid) compressed. — [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare); superseded by [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- Startup: a Worker must parse and execute its global scope within 1 second; "Larger bundles and expensive initialization code in global scope increase startup time"; exceeding it fails deploy with error 10021. Memory is 128 MB per isolate. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- `wrangler check startup` (Wrangler 4.116.0+, 31 July 2026) reports raw and gzip bundle size and a local startup CPU profile. Cloudflare's example: a 7,171 KiB (2,197 KiB gzip) bundle with 38.5 ms active startup CPU locally. "Large bundles and costly startup work can introduce cold-start latency". — [Cloudflare changelog, 2026-07-31](https://developers.cloudflare.com/changelog/post/2026-07-31-wrangler-startup-profile-summary/)
- Typical sizes with dates:
  - Next.js via OpenNext, `create-next-app`: 14 MiB to 8 MiB (2.3 to 1.6 MiB gzip) with `@opennextjs/cloudflare` 1.2 on 5 June 2025; stopping preloading of all routes made startup "typically 100ms faster" for medium apps. — [Cloudflare changelog, 2025-06-05](https://developers.cloudflare.com/changelog/post/2025-06-05-open-next-size/)
  - vinext, 33-route app: server bundle 270.1 KB gzip (8 December 2026). — [vinext benchmarks](https://vinext.dev/benchmarks)
  - Hono sample app: 11.47 KiB upload / 4.34 KiB gzip; `hono/tiny` "under 14kB" minified. — [Hono docs](https://hono.dev/docs/)
  - A one-schema Worker: 141.43 KiB raw with Zod 4.3.6 vs 11.92 KiB with Valibot 1.3.1 (Wrangler 4.81.1). — [Valibot blog, 2026-05-26](https://valibot.dev/blog/dependency-size-and-cold-starts/)
- Module loading: the existing registry "compiles the entire Worker bundle up front, whether or not a module is imported", with a copy per isolate. The rewritten registry compiles modules "when first imported (statically or dynamically)", but it is opt-in through the `new_module_registry` compatibility flag, which has no default date yet. — [Cloudflare blog, 2026-09-09](https://blog.cloudflare.com/workers-module-registry-nodejs/)
- Cloudflare's size-reduction advice: remove dependencies; move config, static assets, and binary data to KV, R2, D1, or Static Assets; split functionality across Workers with service bindings. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- SvelteKit's docs advise importing large libraries only on the client when the Worker exceeds size limits. — [SvelteKit adapter-cloudflare docs](https://svelte.dev/docs/kit/adapter-cloudflare)

### Inferences
- Today, code-splitting a Worker with the Vite plugin produces separate chunks but, without `new_module_registry`, does not avoid compiling them at startup. Route-level lazy loading only pays off once that flag is on. A Workers-native framework should emit per-route chunks and test with the flag.
- The size spread is about three orders of magnitude (Hono ~11 KiB, vinext app ~270 KB gzip, OpenNext ~8 MiB). With cold starts at roughly 0.01-0.1% of requests after sharding, bundle size matters most for low-traffic sites and tail latency, less for steady-traffic sites.
- A second lever is not shipping code at all for static routes: prerendered pages served by Static Assets involve no isolate.

### Gaps
- No Cloudflare source gives cold-start milliseconds per megabyte. A "1 ms per 10 KB" figure appeared in a dev.to post and could not be traced to Cloudflare; excluded.
- I found no worker bundle sizes for Astro, React Router, TanStack Start, SvelteKit, or Nuxt starters on Workers. These are cheap to measure with `wrangler deploy --dry-run --outdir`.

## 6. Common Workers-specific pitfalls for frameworks (Node APIs, global state, AsyncLocalStorage, buffering, cache/ISR, images, bindings)

### Takeaway
Most historic pitfalls have been softened by platform changes in 2026 (Node compatibility on by default, `cloudflare:workers` `env` import everywhere, Workers Cache), but three remain structural: anything that buffers or re-wraps the response stream, ISR machinery bolted on with KV/R2/D1/Durable Objects, and native or CommonJS dependencies.

### Cited Findings
- Node APIs: for compatibility dates of 2026-08-04 or later, Workers enables `nodejs_compat` and `nodejs_compat_v2` by default. `AsyncLocalStorage` is supported, but `enterWith()` and `disable()` are not, the full `async_hooks` API is not implemented, and thenables do not fully propagate context (use `AsyncLocalStorage.snapshot()`). — [Workers AsyncLocalStorage docs](https://developers.cloudflare.com/workers/runtime-apis/nodejs/asynclocalstorage/)
- Native modules cannot load in Workers (no Node-API addons): sharp, resvg, satori, lightningcss, `@napi-rs/canvas`. — [vinext README](https://github.com/cloudflare/vinext)
- CommonJS is not supported in workerd for Astro dev; packages must be pre-bundled. — [Astro Cloudflare adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- `fs` is unavailable; SvelteKit provides `read` from `$app/server`, which fetches from deployed assets. — [SvelteKit adapter-cloudflare docs](https://svelte.dev/docs/kit/adapter-cloudflare)
- Global scope: environment variables should be read only inside the event lifecycle, not in global scope (Nitro guidance); expensive global-scope work counts against the 1-second startup limit. — [Nitro Cloudflare docs](https://nitro.build/deploy/providers/cloudflare); [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- Buffering: with OpenNext, cacheable (non-`force-dynamic`) pages "buffered the entire response before sending bytes", destroying TTFB; adapter layers copied each chunk. — [Cloudflare blog, 2025-10-14](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Bindings access by framework:
  - `import { env } from 'cloudflare:workers'`: Astro, SvelteKit, vinext, Nitro (also `event.req.runtime.cloudflare.env`). — [Astro adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/); [SvelteKit docs](https://svelte.dev/docs/kit/adapter-cloudflare); [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/); [Nitro docs](https://nitro.build/deploy/providers/cloudflare)
  - Local emulation: workerd via the Cloudflare Vite plugin (Astro, React Router, TanStack Start, vinext, SvelteKit preview); Miniflare inside Nitro; bindings to other Workers and queue consumers are not available locally in Nitro. — [Cloudflare Vite plugin docs](https://developers.cloudflare.com/workers/vite-plugin/); [Nitro docs](https://nitro.build/deploy/providers/cloudflare)
- ISR on OpenNext: incremental cache on R2 (recommended), Static Assets (read-only, fastest, SSG only), or KV ("We do not recommend using KV because it is eventually consistent"); `withRegionalCache` in `long-lived` mode reuses ISR/SSG responses for up to 30 minutes; a Durable Object queue (`DOQueueHandler`) deduplicates time-based revalidation, default 10 DO instances x 5 parallel = 50 concurrent revalidations; tag cache on D1 (`d1NextTagCache`, low traffic) or sharded Durable Objects (`doShardedTagCache`, recommended for most sites); cache purge through a `BucketCachePurge` Durable Object needs a zone and API token. — [OpenNext caching docs](https://opennext.js.org/cloudflare/caching); [OpenNext perf tips](https://opennext.js.org/cloudflare/perf)
- ISR on vinext: stale-while-revalidate through a pluggable cache handler; launch default was `KVCacheHandler`, with R2 suggested for large payloads; by 1.0 it supports Workers Cache. — [Cloudflare blog, 2026-02-24](https://blog.cloudflare.com/vinext); [Cloudflare blog, 2026-09-28](https://blog.cloudflare.com/vinext-nextjs-on-vite/)
- Static asset headers: Cloudflare's default for static files under OpenNext is `max-age=0, must-revalidate`; immutable caching must be added in `public/_headers` for `/_next/static/*`. `_headers` never applies to Worker-generated responses (Astro, SvelteKit). — [OpenNext caching docs](https://opennext.js.org/cloudflare/caching); [SvelteKit docs](https://svelte.dev/docs/kit/adapter-cloudflare)
- `run_worker_first` makes matching requests always invoke (and bill) the Worker, and on the Free tier returns 429 once request limits are exceeded. Smart Placement combined with `run_worker_first` may place poorly because the whole Worker is placed as one unit. — [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/); [Static Assets routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)
- Version skew: HTML and asset requests may hit different Worker versions after a deploy. — [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- Images: Astro defaults to the Cloudflare Images binding; vinext has no build-time image optimisation and optimises at request time on Cloudflare. — [Astro adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/); [vinext README](https://github.com/cloudflare/vinext)
- A reported TTFB gap between Workers and Vercel on the same OpenNext app was traced to the Firebase SDKs using `new Function()`, which Workers disallows. Community thread, single case. — [Answer Overflow thread](https://www.answeroverflow.com/m/1379480987053854871)

### Inferences
- OpenNext's ISR needs up to five Cloudflare products (R2, Durable Object queue, D1 or DO tag cache, a purge DO, a zone). Workers Cache collapses most of this into headers plus `ctx.cache.purge`. A new framework should target Workers Cache directly and treat KV/R2 caches as legacy.
- Per-request global state remains the classic isolate pitfall (isolates serve many requests). I did not find a Cloudflare page stating this in the pass, so it is recorded as an inference from the isolate model and the `AsyncLocalStorage` docs' per-request `run()` pattern.

### Gaps
- No source read states `getPlatformProxy` usage per framework in current docs; the frameworks I checked have moved to the Vite plugin or Miniflare-in-Nitro, so `getPlatformProxy` may now be legacy. Unconfirmed.
- I did not find documentation on which framework middlewares buffer streaming responses on Workers, other than the OpenNext case.

## 7. Micro-frontend / fragment approaches Cloudflare has published

### Takeaway
Cloudflare has published three generations: server-composed fragment trees (2022), fragment piercing for legacy apps (2022, later the Web Fragments library), and vertical microfrontends (January 2026, a path-prefix router Worker). Only the last is a documented, templated product path today; none comes with performance numbers.

### Cited Findings
- Fragments architecture (20 October 2022, Peter Bacon Darwin and Igor Minar): the app is a tree of fragments, each its own Worker; the root fragment calls child fragments in parallel through service bindings; each child streams HTML to its parent, which pipes the streams into one response at a `FragmentPlaceholder`. The demo used Qwik for its low client JavaScript. A proof of concept; no metrics in the text. — [Cloudflare blog, 2022-10-20](https://blog.cloudflare.com/better-micro-frontends/)
- Fragment piercing (17 November 2022, same authors): a Gateway Worker in front of a legacy client-rendered app. On a hard navigation it requests the legacy `index.html` and the server-rendered fragment in parallel and combines them into one response stream, so the fragment is visible and interactive before the legacy app boots. The gateway wraps the fragment in a `<piercing-fragment-host>` element; when the legacy app renders a `<piercing-fragment-outlet>`, the host is moved into it without re-rendering, preserving focus, form state, and selection. On client-side navigation the outlet fetches the fragment and streams it in with the `writable-dom` library. A message bus connects fragment and legacy app. Demo: React legacy shell with Qwik and SolidJS fragments. No benchmark figures. — [Cloudflare blog, 2022-11-17](https://blog.cloudflare.com/fragment-piercing/)
- Web Fragments (docs updated 17 March 2025; authors credited as Anfibia Creativa and Igor Minar): a `<web-fragment fragment-id>` custom element; a fragment gateway middleware that routes same-origin requests to fragment endpoints (Fetch-style middleware for Cloudflare Pages, Netlify, Vercel, Hono; Node middleware for Express/Connect); the fragment's DOM lives in a shadow root in the host document while its JavaScript runs in a hidden iframe context that is torn down with the element. Described as seeking early adopters. — [Web Fragments docs](https://web-fragments.dev/documentation/getting-started/)
- Vertical microfrontends (30 January 2026): a router Worker owns the domain and forwards by path prefix through service bindings (`ROUTES` variable, longest path wins, prefix stripped). It uses HTMLRewriter to rewrite `href`, `src`, `srcset`, `action`, `poster`, `data-*` and framework attributes such as `astro-component-url` under known asset prefixes (`/assets/`, `/static/`, `/build/`, `/_astro/`, `/fonts/`; configurable, for example `/_next/`), and rewrites CSS `url()`, `Location` headers, and cookie paths. `preload: true` injects Speculation Rules (Chromium only); `smoothTransitions: true` injects View Transitions CSS (0.3 s). Cloudflare's own dashboard uses the pattern (core dashboard to Zero Trust). No benchmarks; the post notes a blank screen of "some few hundred milliseconds" between Workers without transitions. — [Cloudflare blog, 2026-01-30](https://blog.cloudflare.com/vertical-microfrontends/); [Cloudflare Microfrontends guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/microfrontends/)

### Inferences
- The 2022 fragment-tree design (parallel service-binding fetches, child streams piped into the parent stream) is the closest published Cloudflare precedent for edge-composed streaming UI. It shows the platform primitives are sufficient; what it lacked was conventions and tooling, which the authors named as future work.
- Vertical microfrontends rewrite every HTML and CSS response through HTMLRewriter in a router Worker, adding a hop and per-response CPU. A framework that is base-path-aware avoids the rewriting.

### Gaps
- The Cloudflare blog URL `blog.cloudflare.com/web-fragments/` returned 404; I found no Cloudflare-authored post about the Web Fragments library itself, and the library docs do not mention Cloudflare as owner. Its production use (for example in the Cloudflare dashboard) is unverified.
- How Web Fragments streams fragment HTML into the host document ("reframing", piercing internals) was not described on the page I could read.
- No performance measurements exist in any of the four sources.

## 8. Tuning checklist per framework (Astro, React Router, Next/vinext/OpenNext, SvelteKit, Hono)

### Takeaway
The same five moves apply to every framework: serve static output from Static Assets without invoking the Worker, put Workers Cache in front of on-demand routes, stream bytes without extra transform layers, keep global scope and bundle small, and profile with Wrangler. The per-framework items below map those moves to each framework's switches. The lists are my assembly of documented options; only the items marked with a source are stated by that source.

### Cited Findings

**Applies to all**
- Enable Workers Cache (`"cache": { "enabled": true }`) and send `Cache-Control` with `max-age` and `stale-while-revalidate`, plus `Cache-Tag` for purging; hits skip the Worker and are not billed CPU. Avoid `Vary: *`, which disables caching. — [Cloudflare blog, 2026-07-06](https://blog.cloudflare.com/workers-cache/)
- Measure startup with `wrangler check startup`, and size with `wrangler deploy --outdir bundled/ --dry-run`; move initialisation out of global scope. — [Cloudflare changelog, 2026-07-31](https://developers.cloudflare.com/changelog/post/2026-07-31-wrangler-startup-profile-summary/); [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- Set `NODE_ENV=production` for React; use byte streams with `highWaterMark: 4096`; avoid adapter layers and buffer copies; avoid `JSON.parse` revivers in hot paths. — [Cloudflare blog, 2025-10-14](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Use CPU profiling with DevTools when a Worker nears its CPU limit. — [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

**Astro**
- Prerender where possible; a fully static site needs no `main`. — [Cloudflare Astro guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)
- Use Astro 7 (queued rendering default, "~2.4× faster"). — [Astro 7 blog](https://astro.build/blog/astro-7/)
- Enable `cacheCloudflare()` and `routeRules` with `maxAge`/`swr`/`tags`. — [Astro caching docs](https://docs.astro.build/en/guides/caching/)
- Use `server:defer` for personalised parts and keep props small enough to stay under 2,048 bytes so the request stays a cacheable GET; set `ASTRO_KEY` for rolling deploys. — [Astro server islands docs](https://docs.astro.build/en/guides/server-islands/)
- Set `session: false` when sessions are unused; choose `imageService` deliberately (`{ build: 'compile', runtime: 'cloudflare-binding' }` optimises at build for prerendered pages). — [Astro adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
- Find slow pages with `astro build --timings`; parallelise component fetches. — [Astro 7.4 blog](https://astro.build/blog/astro-740/)

**React Router (v7/v8)**
- Use `@cloudflare/vite-plugin` (the old dev proxy is removed in v8). — [Remix blog, 2026-06-17](https://remix.run/blog/react-router-v8)
- Prerender static routes (v8, or v7.13.1+ with `future.unstable_previewServerPrerendering`); do not use SPA mode with the plugin. — [Cloudflare React Router guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router/)
- Treat RSC as unstable. — [Remix blog, 2026-06-17](https://remix.run/blog/react-router-v8)

**Next.js: vinext**
- Run `npx vinext check` and review the compatibility dashboard before migrating. — [Cloudflare Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)
- Deploy with `npx @vinext/cloudflare deploy --warm-cache` so high-traffic pages are cached before promotion. — [Cloudflare blog, 2026-09-28](https://blog.cloudflare.com/vinext-nextjs-on-vite/)
- Choose a cache adapter (`workersCacheCdnAdapter()`, `kvDataAdapter()`, `staticAssetsAdapter()`, `responseStoreAdapter()`); avoid native modules; do not depend on Cache Components / PPR. — [vinext README](https://github.com/cloudflare/vinext)

**Next.js: OpenNext**
- Keep `@opennextjs/cloudflare` current; SSG-only sites use the Static Assets incremental cache with `enableCacheInterception: true`; sites with revalidation use R2 wrapped in `withRegionalCache(..., { mode: "long-lived" })`, the Durable Object queue, the sharded DO tag cache, and automatic cache purge; add `/_next/static/*` immutable headers in `public/_headers`; deploy middleware and the main server as separate Workers so cached pages bypass the server; avoid KV for the incremental cache. — [OpenNext perf tips](https://opennext.js.org/cloudflare/perf); [OpenNext caching docs](https://opennext.js.org/cloudflare/caching)
- Use the Node.js runtime, not the Edge runtime. — [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare)
- Mark dynamic pages `force-dynamic` if they must stream; cacheable pages are buffered. — [Cloudflare blog, 2025-10-14](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)

**SvelteKit**
- Use `adapter-cloudflare` (Workers Static Assets); prerender routes that need file access; import large libraries client-side only; set headers for dynamic responses in the `handle` hook, since `_headers` covers static assets only; test with `vite preview` in workerd. — [SvelteKit adapter-cloudflare docs](https://svelte.dev/docs/kit/adapter-cloudflare)

**Hono**
- Use the `hono/tiny` preset when size matters (under 14 kB); RegExpRouter is the fastest router, LinearRouter suits apps that initialise per run. — [Hono docs](https://hono.dev/docs/)
- Serve the SPA or static files from Static Assets with `not_found_handling: single-page-application` so those requests do not invoke the Worker. — [Cloudflare Hono guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/hono/)
- Stream HTML with `renderToReadableStream` and `Suspense` from `hono/jsx/streaming`. — [Hono JSX guide](https://hono.dev/guides/jsx)

### Inferences
- What a Workers-native framework must do better than the incumbents, derived from the evidence in sections 2-6: (1) render HTML in low single-digit CPU milliseconds, against Cloudflare's 10-20 ms range for SSR workloads; (2) write directly to a byte stream with no transform chain; (3) emit a server bundle in the tens of kilobytes, nearer Hono than vinext's ~270 KB gzip; (4) make Workers Cache directives and tag purging first-class in the route API, as Astro 7 has done; (5) need no `nodejs_compat` surface or native modules; (6) keep per-route code lazy and be ready for `new_module_registry`.
- The case for optimising Astro instead: it already does (4), runs workerd at every stage, is owned by Cloudflare, and its main cost centre (rendering) improved ~2.4x in 2026. The gap a new framework could claim is narrow: React-free interactive islands with a smaller server runtime, and measured CPU cost per render, which nobody has published for Astro on Workers.
- The case for optimising a React framework is weaker on the evidence: React Router's RSC is unstable, vinext's maturity signals conflict, and the documented React-on-Workers costs (streams, serialisation, dev-mode traps) are inherent to the React server runtime.

### Gaps
- None of the checklists has been validated by measurement in this research. The report should recommend a small benchmark on Workers (same page in Astro 7, React Router v8, vinext, SvelteKit, Hono JSX) measuring CPU ms per request from Workers analytics, TTFB, bundle size, and `startup_time_ms`.
- I found no official TanStack Start or Nuxt tuning guidance specific to Workers beyond setup.
