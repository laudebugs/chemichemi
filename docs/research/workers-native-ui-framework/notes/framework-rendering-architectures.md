# Rendering, hydration and reactivity architectures of modern UI web frameworks (as of 9 December 2026)

Reading notes for the report writer:

- Every figure carries its date and source. "Measured 2026-12-09" means this researcher installed the package from npm on that date and measured it (method in the client payload section). Those numbers are first-hand but from one build setup; treat them as indicative, not as vendor claims.
- "Secondary" marks a claim that comes from a news site or search summary and was not confirmed on the project's own page.
- Version and release-date facts marked "npm registry" were read with `npm view` on 2026-12-09.

## 1. Per-framework architecture: server rendering, streaming, activation, reactivity, compiler, minimum runtime

### Takeaway

The field has converged on a shared feature list (out-of-order streaming, server functions, async-aware reactivity, optimistic UI, single-flight mutations) while still splitting three ways on activation: re-execute components (React, Vue, Svelte, Solid, Preact, Lit), resume from serialized state (Qwik, Marko 6), or never activate at all and let the server drive the DOM (htmx, Turbo, Datastar, LiveView). The lowest client costs come from compilers that analyse reactivity at the expression level (Marko 6, Svelte 5, Solid, Vue Vapor, Ripple), not from smaller virtual DOMs.

### Cited Findings

#### Current versions (npm registry, 2026-12-09)

- React 19.3.1 is `latest` (19.3.0 published 2026-09-09); Next.js 16.5.1; Astro 7.4.14 (7.0.0 published 2026-06-22, 6.0.0 on 2026-03-10); Svelte 5.60.2 (no Svelte 6 yet); Vue 3.5.47 is `latest` while 3.6 is still a release candidate (`rc` tag = 3.6.0-rc.18); Nuxt 4.7.1; solid-js 2.0.5 (2.0.0 published 2026-11-17); Marko 6.5.6; Preact 11.3.0 (11.0.0 published 2026-09-30); Qwik 2 is still a release candidate (`@qwik.dev/core` `latest` tag = 2.0.0-rc.6) and Qwik 1 is at 1.20.5; Hono 5.0.0 (published 2026-12-08); htmx 4.0.2 on the `next` tag and 2.0.11 on `latest`; Turbo 8.0.23; Alpine 3.17.6; Lit 3.3.3 — [npm react](https://www.npmjs.com/package/react), [npm next](https://www.npmjs.com/package/next), [npm astro](https://www.npmjs.com/package/astro), [npm svelte](https://www.npmjs.com/package/svelte), [npm vue](https://www.npmjs.com/package/vue), [npm nuxt](https://www.npmjs.com/package/nuxt), [npm solid-js](https://www.npmjs.com/package/solid-js), [npm marko](https://www.npmjs.com/package/marko), [npm preact](https://www.npmjs.com/package/preact), [npm @qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core), [npm hono](https://www.npmjs.com/package/hono), [npm htmx.org](https://www.npmjs.com/package/htmx.org), [npm @hotwired/turbo](https://www.npmjs.com/package/@hotwired/turbo), [npm alpinejs](https://www.npmjs.com/package/alpinejs), [npm lit](https://www.npmjs.com/package/lit)
- Vue's GitHub release list shows v3.6.0-rc.18 (4 Dec, pre-release) and v3.5.47 (3 Dec, "Latest"), so Vapor mode has not shipped in a stable Vue release — [vuejs/core releases](https://github.com/vuejs/core/releases)

#### React 19.x and Next.js 16

- Streaming model: wrapping a slow component in `<Suspense>` makes the server send the fallback first; when data is ready "React will send additional HTML into the same stream" as a hidden `<div hidden id=…>` followed by an inline `<script>` that moves it into the placeholder. Chunks need not arrive in tree order, so this is out-of-order streaming by inline-script swap — [reactwg/react-18 discussion 37](https://github.com/reactwg/react-18/discussions/37)
- Selective hydration: hydration happens per Suspense boundary; "React always hydrates in the parent-first order"; if a user clicks an unhydrated boundary, "React will synchronously hydrate the comments during the capture phase of the click event"; hydration inside boundaries "happens with tiny gaps in which the browser can handle events". A maintainer later noted "we've removed replaying events for most cases" — [reactwg/react-18 discussion 37](https://github.com/reactwg/react-18/discussions/37)
- React 19.2 (1 Oct 2025) batches reveals of server-streamed Suspense boundaries "for a short time" and stops batching "if the total page load time is approaching 2.5s" so the throttle never causes an LCP miss — [React 19.2 post](https://react.dev/blog/2025/10/01/react-19-2)
- Partial Pre-rendering is a React-level API since 19.2: `prerender()` returns `{prelude, postponed}`; the static prelude goes to a CDN and `resume(<App/>, postponed)` later streams the dynamic holes. `resumeAndPrerender` produces full static HTML — [React 19.2 post](https://react.dev/blog/2025/10/01/react-19-2)
- React 19.2 advises Node users to keep Node streams: "Node Streams are much faster than Web Streams in Node, and Web Streams do not support compression by default" — [React 19.2 post](https://react.dev/blog/2025/10/01/react-19-2)
- `<Activity mode="hidden">` "hides the children, unmounts effects, and defers all updates until React has nothing left to work on", which lets an app pre-render likely next screens in the background — [React 19.2 post](https://react.dev/blog/2025/10/01/react-19-2)
- Server Components: they render "ahead of time, before bundling, in an environment separate from your client app or SSR server", "are not sent to the browser", can be `async`, and can pass an un-awaited promise to a client component that reads it with `use()` so the data streams later. There is no directive for a Server Component; `"use server"` marks Server Functions and `"use client"` marks the client boundary — [React Server Components reference](https://react.dev/reference/rsc/server-components)
- The bundler-facing RSC APIs "do not follow semver and may break between minors in React 19.x"; React recommends pinning a version — [React Server Components reference](https://react.dev/reference/rsc/server-components)
- React Compiler 1.0 shipped 7 Oct 2025. It "is a build-time tool that optimizes your React app through automatic memoization"; it does not change React's re-render-the-component model. Meta Quest Store reported "initial loads and cross-page navigations improve by up to 12%, while certain interactions are more than 2.5× faster" — [React Compiler 1.0 post](https://react.dev/blog/2025/10/07/react-compiler-1)
- Next.js 16 shipped 21 Oct 2025 with Cache Components ("New model using Partial Pre-Rendering (PPR) and use cache for instant navigation"); the old `experimental.ppr` flag was removed — [Next.js 16 post](https://nextjs.org/blog/next-16)
- Next.js 16.4 (6 Oct 2026) recommends Cache Components "as the best choice for every Next.js app", makes it the default for `create-next-app`, and states it "will become the default in Next.js 17". The model is enabled by two flags, `cacheComponents: true` and `partialPrefetching: true` — [Next.js 16.4 post](https://nextjs.org/blog/next-16-4)
- With `'use cache'`, Next.js can "serve the prerendered blog post from cache … and render the UserAvatar at request time, all from the same HTTP response". `ensureStatic` (`'navigation' | 'prefetch' | 'shell'`) fails the build if a dynamic component enters a route meant to be static; `await navigation()` and `await prefetch()` exclude content from a prefetch stage — [Next.js 16.4 post](https://nextjs.org/blog/next-16-4)
- Next.js 16.4 ships React 19.3 ("stable View Transitions and Fragment Refs, the new `browser()` API") and an experimental Rust port of React Compiler — [Next.js 16.4 post](https://nextjs.org/blog/next-16-4)

#### Astro 5, 6 and 7

- Astro renders every UI component to HTML and CSS, "stripping out all client-side JavaScript automatically"; a `client:*` directive turns a component into a client island "hydrated separately from the rest of the page". `client:idle` loads "when the browser becomes idle"; `client:visible` "only once it enters the viewport" — [Astro islands concept](https://docs.astro.build/en/concepts/islands/)
- Server islands (`server:defer`): at build time Astro removes the component and injects a small script in its place; the browser then fetches the island's HTML from a special endpoint (path like `/_server-islands/Avatar`). Each island loads independently. Props are encrypted and sent as a query string on a `GET`, so `Cache-Control` applies; over 2048 bytes Astro switches to `POST`, which is not cached. Fallback content comes from `slot="fallback"` — [Astro server islands guide](https://docs.astro.build/en/guides/server-islands/)
- Astro 6 (stable 2026-03-10 per npm) stabilised live content collections, which "fetch content at request time" — [Astro 6 post](https://astro.build/blog/astro-6) (secondary summary; date from [npm astro](https://www.npmjs.com/package/astro))
- Astro 7.0 (2026-06-22) rewrote the `.astro` compiler in Rust, moved Markdown to a Rust pipeline, upgraded to Vite 8, stabilised route caching and added a `src/fetch.ts` "Advanced Routing" entry point. Reported build gains are 15 to 61 percent (secondary) — [Astro 7 post](https://astro.build/blog/astro-7/), [InfoQ on Astro 7](https://infoq.com/news/2026/08/astro-7-release-speed)

#### Qwik 1 and 2

- Resumability as Hevery defines it: the server serialises the handlers (WHAT), their locations (WHERE), app state and framework state into HTML; one global listener catches events and a factory creates each handler lazily when its event fires — [Hydration is Pure Overhead](https://www.builder.io/blog/hydration-is-pure-overhead)
- Qwik 2.0 reached release candidate on 1 Oct 2026 as `@qwik.dev/core@2.0.0-rc.0`; as of 2026-12-09 npm `latest` is 2.0.0-rc.6, so there is no stable 2.0 — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/), [npm @qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core)
- Qwik 2 replaces v1's HTML comment markers with "a single encoded string at the end of the HTML" and keeps a virtual tree "in memory as small VNode objects", materialised lazily; the scheduler yields "every 15 ms" — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/)
- Out-of-order streaming was not possible in Qwik 1 and is experimental in Qwik 2: with `<Pending>` boundaries "the server stops waiting for them" and "A small inline script swaps it in" — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/)
- The Qwik 2 preloader "no longer follows your app's own dynamic imports, and it yields to the browser so it doesn't block input" — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/)
- Third-party measurement of the same starter app on 2026-10-02: JS fetched before `load` fell from 59,435 B (3 files, v1) to 9,048 B (2 files: Qwikloader and preloader, v2); the Qwikloader grew from 3,100 B to 5,222 B; total client bundle grew from 115,020 B to 193,491 B; speculative prefetch during 3 s idle grew from 9 files / 8,938 B to 29 files / 161,612 B; the inline out-of-order swap script was 1,769 B — [Classmethod Qwik 2 RC analysis](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)

#### Marko 5 and 6

- Server output is "a series of string concatenations that build up an HTML document", rendered "directly to an HTML stream in a single pass"; Marko says it has supported streaming "since 2013" — [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast)
- Marko 6 resumes: the server embeds comment markers and serialised state; the client code "doesn't re-render templates during initialization". Client output has no JS representation of the DOM — [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast)
- Reactivity is resolved at build time: "No dependency tracking happens at runtime." The runtime runs a precomputed update sequence, and each template imports only the helpers it uses — [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast)
- Bundle size is "determined purely by the amount of interactivity, not by component architecture"; islands decide at component level while Marko "analyzes at the expression level". Older Marko versions used islands — [Fine-Grained Bundling](https://markojs.com/docs/explanation/fine-grained-bundling)
- By August 2026 a template with no interactivity "stays out of the client bundle entirely", and a `client` statement alone no longer loads the resume runtime. An experimental "persisted pages" branch keeps browser state across navigations: the server sends only changed values and the browser patches the live page without an HTML diff — [Marko in August 2026](https://markojs.com/docs/newsletter/august-2026)
- Marko 6's compiled client output for a counter, as observed 2026-12-09: a template string `"<button> </button>"`, a compact "walks" string that locates dynamic nodes, and three helper calls (`_let`, `_on`, `_text`) — measured from [npm marko 6.5.6](https://www.npmjs.com/package/marko) with [npm @marko/compiler](https://www.npmjs.com/package/@marko/compiler)

#### SolidJS 1.9 / 2.0 and SolidStart

- Solid 2.0.0 was published 2026-11-17 — [npm solid-js](https://www.npmjs.com/package/solid-js)
- Solid 2.0 puts async in the reactive graph: "A computation can return a Promise or an async iterator, and everything downstream just handles it." `createResource`, `batch`, `startTransition`, `on`, `produce`, `createComputed` and `createMutable` are removed. Optimistic state "rolls back so the server stays the source of truth"; `live()` streams server functions over persistent connections — [Solid 2.0.0 release notes](https://newreleases.io/project/github/solidjs/solid/release/solid-js@2.0.0)
- The 2.0.0 changelog lists "Async everywhere", "Update to R3 based signals", "boundary-local snapshot hydration", `ssrSource` modes with async-iterable streaming, and a `Reveal` component with "streaming fragment coordination" — [Solid CHANGELOG](https://raw.githubusercontent.com/solidjs/solid/refs/heads/main/packages/solid/CHANGELOG.md)
- SolidStart 2.0 (September 2026) dropped Vinxi for Vite's Environment API on Vite 8, then entered maintenance days later. In Solid 2.0, server functions moved into core and serving moved into "start mode"; the team said "Start mode replaces SolidStart" (secondary) — [InfoQ on SolidStart 2](https://www.infoq.com/news/2026/09/solid-start-v2/)
- A secondary report says the Solid runtime grew from about 4.8 KB to 20.3 KB in 2.0, mostly the async scheduler. This was not confirmed on a Solid page — [AlternativeTo on Solid 2.0](https://alternativeto.net/news/2026/11/solid-2-0-reaches-stable-after-five-years-rebuilding-async-into-its-reactive-core/)

#### Svelte 5 and SvelteKit

- `await` in components arrived in Svelte 5.36 behind `experimental.async`; "The experimental flag will be removed in Svelte 6." It can appear at the top of `<script>`, in `$derived`, and in markup — [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions)
- Updates are synchronised: "changes to that state will not be reflected in the UI until the asynchronous work has completed". The `pending` snippet of `<svelte:boundary>` shows only on first creation — [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions)
- Async SSR is not streamed yet: other `await` expressions resolve before `render(...)` returns, and "In the future, we plan to add a streaming implementation that renders the content in the background" — [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions)
- `fork(...)` (5.42) runs expected async work ahead of time and is "mainly intended for frameworks like SvelteKit to implement preloading" — [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions)
- Remote functions (SvelteKit 2.27+) are still experimental and "come in four flavours: `query`, `form`, `command` and `prerender`"; arguments and results are serialised with devalue and validated with a Standard Schema library — [SvelteKit remote functions](https://svelte.dev/docs/kit/remote-functions)

#### Vue 3.5 / 3.6 and Nuxt 4

- Vapor mode is feature-complete only in release candidates; the 3.6 RC changelog shows it requires `<script setup>` ("reject vapor scripts without script setup"), and that VDOM interop is a separate `vaporInteropPlugin` that is tree-shaken when unused — [Vue minor-branch CHANGELOG](https://raw.githubusercontent.com/vuejs/core/minor/CHANGELOG.md)
- Nuxt 4 lazy hydration is declared per lazy component with one of `hydrate-on-visible`, `hydrate-on-idle`, `hydrate-on-interaction` (default events `pointerenter`, `click`, `focus`), `hydrate-on-media-query`, `hydrate-after`, `hydrate-when`, or `hydrate-never`. Changing any prop hydrates the component at once, and "Updating the model in one component can trigger hydration in all components bound to that model" — [Nuxt components docs](https://nuxt.com/docs/4.x/directory-structure/app/components)

#### Preact and Fresh

- Fresh islands are plain Preact components "rendered both on the server and in the client"; only island JavaScript ships. Island props may be primitives, `Map`/`Set`, `Date`, `URL`, `RegExp`, `Uint8Array`, Temporal objects, server-rendered JSX, and Preact signals with serialisable values; "Passing functions to an island is not supported." The docs' latest version is 2.3.3 — [Fresh islands docs](https://usefresh.dev/docs/concepts/islands)
- The Deno team is reported to be joining Cloudflare, with the Deno runtime entering a one-year maintenance window (secondary; two accounts differ on wording) — [releases.sh digest 2026-10-05](https://releases.sh/collections/js-toolchain/digest/2026-10-05)

#### Lit and Declarative Shadow DOM

- `@lit-labs/ssr` is still a Labs package. It renders to static HTML without emulating the full DOM and supports streaming. Limits: "Async component work is not supported" and "Only Lit components using shadow DOM is supported" — [Lit SSR overview](https://lit.dev/docs/ssr/overview/)

#### Hono JSX / HonoX

- `hono/jsx` supports async components (`c.html()` "will await automatically") and experimental `Suspense` with `renderToReadableStream()`, where "the content in the fallback will be rendered first" — [Hono JSX guide](https://hono.dev/docs/guides/jsx)
- `hono/jsx/dom` is the client runtime: "The counter program in `hono/jsx/dom` is only 2.8KB with Brotli compression, but 47.8KB for React." The docs now recommend signals for new code and state that from v5 no new features go into hooks — [Hono JSX DOM guide](https://hono.dev/docs/guides/jsx-dom)

#### htmx 2 and 4

- htmx 4.0.0 was released 2026-08-28 but stays on the npm `next` tag until early 2027. It moved from `XMLHttpRequest` to `fetch()`, which enables streamed responses; adds `hx-sse`, `hx-ws` and `hx-multipart`; puts `morphInner`/`morphOuter` swaps in core; adds `<hx-partial>` for multi-target updates; and makes attribute inheritance explicit (`:inherited`). It no longer caches history in `localStorage`; back navigation re-fetches — [htmx 4.0.0 announcement](https://four.htmx.org/announcements/2026-08-28-htmx-4.0.0-is-released)

#### Hotwire Turbo 8

- Page refreshes can morph instead of replace (`<meta name="turbo-refresh-method" content="morph">`), using idiomorph, so "Turbo will only update the DOM elements that have changed". `data-turbo-permanent` excludes an element; a `refresh` stream action lets the server broadcast one generic "refresh" signal — [Turbo page refreshes](https://turbo.hotwired.dev/handbook/page_refreshes)

#### Datastar

- Datastar ships "a single 12.52 KiB file", accepts `text/html` and `text/event-stream` responses, and lets the backend "Modify the DOM and state" with calls such as `sse.PatchElements(...)`; attributes bind to signals (`data-attr:center-x="$x"`) — [Datastar home page](https://data-star.dev/)

#### Phoenix LiveView

- LiveView 1.2.15: "A LiveView begins as a regular HTTP request and HTML response, and then upgrades to a stateful view on client connect"; a server process lives for the connection and "renders updates to a page as diffs". Streams manage "large collections on the client without keeping the resources on the server"; `assign_async/3` tasks start only once the socket is connected — [Phoenix.LiveView docs](https://phoenix-live-view.hexdocs.pm/Phoenix.LiveView.html)

#### Newer entrants: Ripple, Remix 3

- Ripple (Dominic Gannaway, public December 2025) is a compiler-driven, TypeScript-first framework with fine-grained reactivity and no virtual DOM, now built around `.tsrx` files (secondary) — [InfoQ on Ripple](https://www.infoq.com/news/2025/12/ripple-front-end-framework-open), [Ripple repository](https://github.com/Ripple-TS/ripple)
- Remix 3 is "no longer built on React" and is "a ground-up rethinking of full-stack web development" — [Carniato, Heading into 2026](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)
- The Remix 3 release candidate post (31 Aug 2026) describes "a brand-new UI runtime complete with composable event handling, styles, animations, and built-in components" and navigation that can update "the whole document or a targeted frame"; release was scheduled for 2 Oct 2026 — [Remix 3 release candidate](https://remix.run/blog/remix-3-release-candidate)

### Inferences

- React is the only major framework whose answer to client cost is architectural (keep components on the server through RSC, cache at component level) and not a compiled, finer-grained client. The compiler memoises; it does not remove the hydration pass.
- Partial Prerendering and Astro server islands solve the same problem (static shell from a CDN, dynamic holes later) with opposite transports: PPR resumes in the same HTTP response, server islands issue one extra `GET` per island. For a framework on an edge runtime, the same-response form avoids a round trip, while the separate-request form lets each hole be cached independently.
- Qwik 2 moved towards an in-memory VNode tree and a larger core, and Solid 2 took on a larger runtime for async. Both show that "smallest runtime" and "richest async model" pull against each other; Marko 6 is the one project still shrinking its runtime in 2026.
- Svelte still lacks streamed async SSR, so a new framework that ships out-of-order streaming with compiled templates would be ahead of Svelte and level with Solid and Marko.

### Gaps

- Leptos and Dioxus (Rust/Wasm) and Alpine's internals were not researched in this session; no sourced claims are offered for them.
- No primary Vue page with Vapor performance or bundle numbers was reached; the 3.6 changelog excerpt read here covers only rc.7 to rc.18.
- The Marko 6 claim that it became the npm default in June 2026 comes from a search summary of the Marko newsletter and was not opened; npm shows `marko@6.0.0` published 2025-04-11.
- The Solid "The Long Hold" announcement post could not be found by search; Solid 2.0 feature claims rest on the release notes and changelog.
- Remix 3's component model, `clientEntry()` hydration and Preact-fork runtime are described only in secondary articles ([Appwrite blog](https://appwrite.io/blog/post/remix-3-whats-changing-and-why-it-matters), [Better Stack guide](https://betterstack.com/community/guides/scaling-nodejs/remix-3-beyond-react/)); whether 3.0 stable shipped on 2 Oct 2026 was not confirmed.
- Hono 5.0.0 appears on npm (2026-12-08) but no release notes were found; what changed in `hono/jsx` is unknown.
- The React Flight wire format details (row-based stream of module references, JSON-like chunks) were not read from a primary source in this session.

## 2. SSR string-building performance and published benchmarks

### Takeaway

Compiled string concatenation beats virtual-DOM tree walking by up to roughly 9x in micro-benchmarks, but whole-framework overhead (routing, RSC serialisation, stream adapters, double-serialised hydration data) often costs more than the renderer itself. Published numbers are sparse, mostly dated 2023 to early 2026, and none compares the December 2026 versions head to head.

### Cited Findings

- Why strings win: Marko's server build is "a series of string concatenations" in "a single pass" with no intermediate tree, whereas virtual-DOM frameworks need two passes, building a tree in memory and then serialising it — [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast)
- eknkc/ssr-benchmark, renderer-only table (1000-row table with two UUID columns, async data, mocked request/response, Node 20.6.1, MacBook Pro M1 Pro; undated on the page, so treat as roughly 2023 to 2024): Marko 6675 ops/s; Kita 3074; Hono JSX 945; Vue 897; React 764; Qwik 622; Solid 613 (Solid's body is 215.93 kB against about 97 kB for the others because it includes hydration data) — [eknkc/ssr-benchmark](https://github.com/eknkc/ssr-benchmark)
- Same benchmark, framework table: React alone 766 ops/s; SvelteKit 589; Remix 449; Nuxt 381; Qwik City 278; Next.js pages router 104; Astro 99; Next.js app router 53 (14.45x slower than bare React). The "duplication" column shows x2.00 body size for SvelteKit, Remix, Nuxt and Next, meaning data is sent once as HTML and once as a hydration payload — [eknkc/ssr-benchmark](https://github.com/eknkc/ssr-benchmark)
- Platformatic "SSR Performance Showdown" (about August 2024 by inference; React 19 RC and Svelte 5 pre-release; 2,398-`<div>` spiral; Fastify with `@fastify/vite`; M1 MacBook Air, Node 22): fastify-html 1088 req/s; Vue 1028; Svelte 5 968; Solid 907; Preact 717; React 19 RC 572; EJS 443. On Solid the author notes "a lot of the performance toll is coming from this extra fragment that needs to be sent over the wire" (hydration IDs) — [Platformatic SSR showdown](https://blog.platformatic.dev/ssr-performance-showdown.md)
- Platformatic React meta-framework benchmark (early 2026; e-commerce app, 1,000 req/s target on AWS EKS, 6 cores per runtime): TanStack Start averaged 12.79 ms (Watt) and 13.73 ms (Node) with 100% success; React Router v7 also 100% success, with TanStack Start showing 25% higher throughput and 35% lower latency; Next.js 15.5.5 averaged 8 to 11 s latency at about 60% success. Moving to Next.js 16.2.0-canary.66 raised throughput from 322 to 701 req/s with a 431 ms median — [Platformatic React SSR framework benchmark](https://blog.platformatic.dev/react-ssr-framework-benchmark-tanstack-start-react-router-nextjs)
- The cause of that Next.js gain was RSC deserialisation: `JSON.parse` with a reviver was a hotspot, and facebook/react#35776 (merged 19 Feb 2026) parses plainly then walks the tree, for roughly a 75% speedup in RSC chunk deserialisation — [Platformatic React SSR framework benchmark](https://blog.platformatic.dev/react-ssr-framework-benchmark-tanstack-start-react-router-nextjs)
- Theo Browne's October 2025 benchmark as summarised by Vercel (100 iterations; Vercel Fluid 2 vCPU / 4 GB against Cloudflare Workers): Next.js 0.534 s against 1.895 s mean; React SSR 0.138 s against 0.476 s; SvelteKit 0.113 s against 0.292 s; vanilla JS 0.208 s against 0.220 s. Vercel is an interested party — [Vercel Fluid compute benchmark results](https://vercel.com/blog/fluid-compute-benchmark-results)
- Cloudflare's response (14 Oct 2025) found the slowness was mostly not rendering: "From 10-25% of the request processing time was being spent reclaiming memory"; a `pipeThrough()` created "no less than 50 2048-byte `Buffer` instances"; the OpenNext adapter was "needlessly copying every chunk of streamed output data"; a default `ReadableStream` high-water mark of 1 made every chunk a separate read; and a `JSON.parse` reviver ran "well over 100,000 times" per Next.js request. The React SSR benchmark also ran React in development mode because `NODE_ENV` was unset. After fixes "Cloudflare now performs on par with Vercel in every benchmark case except the one based on Next.js" — [Cloudflare: unpacking Workers CPU benchmarks](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Client-side update speed, js-framework-benchmark weighted geometric mean as published by the Qwik team on 1 Oct 2026 (vanilla = 1.00x; results "subject to change"): Qwik 2.0.0-rc.0 1.23x; Vue 3.5.39 1.25x; Angular 22.0.0 zoneless 1.42x; React 19.0.0 with compiler 1.53x; Qwik 1.20.1 2.59x. React's worst row is "swap two rows" at 96.6 ms against 14.1 ms for vanilla (6.85x); creating 10,000 rows took 414.8 ms in React against 208.5 ms vanilla — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/)

### Inferences

- The renderer is rarely the bottleneck in a real framework: bare React renders 766 ops/s while Next.js app router on the same page reaches 53. A new framework gets most of its SSR win by keeping the pipeline thin (no second serialisation pass, no stream adapter chains, byte streams with a sensible high-water mark), and a further multiple by compiling templates to string concatenation.
- On Workers specifically, the Cloudflare findings name concrete traps to design out: value-oriented streams, Node-to-Web stream adapters, buffer concatenation to learn a length, and `JSON.parse` revivers in hot paths.
- Hydration markers and serialised data are a real SSR cost, not only a client cost: Solid's and SvelteKit's doubled body sizes show up directly in throughput.

### Gaps

- No benchmark was found that compares Solid 2.0, Svelte 5.60, Marko 6.5, Vue 3.6 Vapor, Qwik 2 and React 19.3 SSR throughput on one machine in 2026.
- The official krausest results page is rendered by JavaScript and could not be read ([krausest current results](https://krausest.github.io/js-framework-benchmark/current.html)); the only table obtained is the Qwik team's subset, which omits Solid, Svelte, Marko, Preact, Lit and Ripple.
- Marko's "topped the charts … for nearly a decade" SSR claim links to external benchmarks that were not opened; no eBay-published req/s figures were found.
- The Platformatic showdown page states no publication date, and its text does not explain the ranking in terms of strings against virtual DOM.
- Theo Browne's own repository ([t3dotgg/cf-vs-vercel-bench](https://github.com/t3dotgg/cf-vs-vercel-bench)) was not read directly; figures come from Vercel's and Cloudflare's posts.

## 3. Hydration cost taxonomy and what each approach must serialize

### Takeaway

Every activation strategy pays in one of three currencies: re-executed code (hydration), serialised framework state (resumability), or a server round trip per interaction (server-driven HTML). Carniato's and Hevery's shared diagnosis is that hydration repeats work the server already did and ships the page twice; Carniato adds that resumability does not by itself decide how much code loads or when.

### Cited Findings

- Definition: "Hydration is the process to restore a server-rendered app to the state it would be if it were client-rendered"; "It isn't actually recreating the DOM nodes, but the process does run through all the application code as if it were" — [Carniato, Resumability, WTF? (23 Aug 2022)](https://dev.to/this-is-learning/resumability-wtf-2gcm)
- Double data: "we tend to send everything across the wire twice. Once as HTML and once in JavaScript." Carniato splits the duplication into the template, the data, and the realised view — [Carniato, Why Efficient Hydration is so Challenging (3 Feb 2022)](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- State cannot in general be recovered from the HTML: "The challenge is model to view aren't always 1 to 1" (a formatted timestamp may drop the seconds the state needs) — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- No hydration on static routes (drop the script tag): "a cool trick but it isn't really a solve for most things", because adding vanilla JS later ends up "creat[ing] a second app layer" — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- Progressive (lazy) hydration: "Most JavaScript frameworks need to hydrate top-down", so a deep click can still pull a lot of code, and "This approach alone also can't do anything to save us from serializing all the data that could be used" — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- Selective hydration (React): per Suspense boundary, parent first, prioritised by user interaction; still full re-execution of every boundary eventually — [reactwg/react-18 discussion 37](https://github.com/reactwg/react-18/discussions/37)
- Partial hydration / islands: "we only need to hydrate those islands and can skip sending the JavaScript for anything else on the page", but "islands means server rendering each page on navigation", which costs client-side transitions and client state — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- Server Components keep client state across navigation while re-rendering static parts on the server, but "the complexity of this system probably doesn't offset the cost until you get to larger websites and apps" — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- In 2026 Carniato groups islands and RSC together as "very much a different architecture", "more like classic Multi-Page applications in the way they view navigation and mutation", and notes developers found the server/client boundary hard to manage in highly interactive apps — [Carniato, Heading into 2026 (5 Jan 2026)](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)
- What resumability must serialise: "At minimum, we'd need to serialize all the props coming into each component so that they could be woken up independently"; it needs to "undo all the closures we make in our code"; and it requires reactive state that can exist without a component having run — [Carniato, Resumability, WTF?](https://dev.to/this-is-learning/resumability-wtf-2gcm)
- Limit of resumability: "Resumability is not concerned with when code loads, or how much of it does load." Critical interactions still need preloading — [Carniato, Resumability, WTF?](https://dev.to/this-is-learning/resumability-wtf-2gcm)
- Hevery: "Hydration is overhead because it duplicates work"; the server had the handler locations, app state and framework state and "it threw the information away". The recovery step "can easily take 10 seconds on a mobile device" (no measurement given; the article promotes Qwik) — [Hevery, Hydration is Pure Overhead (21 Apr 2022)](https://www.builder.io/blog/hydration-is-pure-overhead)
- Resumability's serialisation cost is visible in Qwik 2: the same starter page carries `qwik/state` of 4,007 B plus `qwik/vnode` of 831 B and a new `:` attribute 104 times, and HTML grew from 19,191 B to 22,991 B (7,115 B to 8,716 B gzipped) against v1 — [Classmethod Qwik 2 RC analysis (measured 2026-10-02)](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)
- Island props must be serialisable in every islands framework checked: Fresh forbids functions; Astro server-island props exclude functions and circular references — [Fresh islands docs](https://usefresh.dev/docs/concepts/islands), [Astro server islands guide](https://docs.astro.build/en/guides/server-islands/)
- Lazy hydration is fragile at the edges: in Nuxt any prop change hydrates the component immediately and shared `v-model` state can hydrate every bound component — [Nuxt components docs](https://nuxt.com/docs/4.x/directory-structure/app/components)
- Marko 6 serialises only state that client-side code can reach, decided by the compiler from the state tree, and "doesn't re-render templates during initialization" — [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast), [Fine-Grained Bundling](https://markojs.com/docs/explanation/fine-grained-bundling)
- Server-driven HTML keeps state on the server: a LiveView process holds it per connection and pushes diffs; nothing is hydrated, but each connected user costs server memory (`:hibernate_after` defaults to 15000 ms to compress idle views) — [Phoenix.LiveView docs](https://phoenix-live-view.hexdocs.pm/Phoenix.LiveView.html)

Summary table built from the findings above:

| Approach | Example | Code run at load | Must serialise | Stated limit |
|---|---|---|---|---|
| Full hydration | React `hydrateRoot`, Vue, Svelte, Solid | whole tree | all data used by any component | page sent twice |
| Progressive / lazy | Nuxt `hydrate-on-*` | deferred, still top-down | all data | deep click loads ancestors |
| Selective | React Suspense boundaries | all, prioritised | all data | still re-executes everything |
| Partial / islands | Astro, Fresh, Marko 5 | islands only | island props | MPA navigation, state lost |
| Server Components | React RSC, Next.js | client components only | Flight payload plus client props | complexity; boundary management |
| Resumable | Qwik, Marko 6 | a loader; handlers on demand | reachable state plus framework graph | serialisation limits; code loading still a separate problem |
| None (server-driven) | htmx, Turbo, Datastar, LiveView | a fixed library | nothing | every interaction is a round trip |

### Inferences

- Expression-level compile-time analysis (Marko 6) gets most of resumability's benefit with less serialised framework state than Qwik's closure-level approach, because the compiler already knows which values the client can touch.
- The double data problem is best attacked at the serialisation boundary: only send values that client code reads, and never send a value the HTML already encodes unambiguously. Any design that cannot prove reachability at build time falls back to "serialise everything".
- For a team building a new framework, "islands with serialisable props" is the cheapest model to implement, and "compiler-proved resumability" the most expensive; the middle path is fine-grained hydration that skips static subtrees (Solid, Svelte, Vue Vapor).

### Gaps

- Carniato's "The Hydration Tax" article named in the brief was not located; the claims above come from his 2022 hydration and resumability articles and his January 2026 outlook.
- No public measurement compares hydration CPU time across frameworks on the same page in 2025 or 2026. Third-party articles claiming "85 percent less hydration" for SolidStart 2 were rejected as unreliable.
- How Solid 2.0's "boundary-local snapshot hydration" and Svelte's "hydratable data" reduce serialised data was not read in detail.

## 4. Streaming techniques and emerging platform proposals

### Takeaway

Every shipping framework does out-of-order streaming the same way: send a fallback, later send hidden HTML plus an inline script that swaps it in. A platform replacement, `<template for>` with processing-instruction placeholders, shipped in Chrome 150 in 2026 with no Firefox or Safari support, so it is usable only as a progressive enhancement behind the script-swap path for now.

### Cited Findings

- Inline-script swap, as React does it: the server emits `<div hidden id="comments">…</div>` followed by a `<script>` that calls `replaceChildren` on the placeholder; this works before the framework's JS has loaded — [reactwg/react-18 discussion 37](https://github.com/reactwg/react-18/discussions/37)
- Qwik 2 uses the same pattern ("A small inline script swaps it in") and also "backpatches" attributes of already-streamed elements with a small inline script; one measured swap script was 1,769 B — [Qwik 2 RC post](https://next.qwik.dev/blog/qwik-2-rc/), [Classmethod Qwik 2 RC analysis](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)
- React throttles reveals so nearby boundaries appear together and to prepare for View Transitions on streamed content — [React 19.2 post](https://react.dev/blog/2025/10/01/react-19-2)
- Solid 2.0 adds a `Reveal` component with "streaming fragment coordination and collapsed fallback mode" and async-iterable streaming — [Solid CHANGELOG](https://raw.githubusercontent.com/solidjs/solid/refs/heads/main/packages/solid/CHANGELOG.md)
- No-JS out-of-order streaming with Declarative Shadow DOM: stream a shell whose `<template shadowrootmode="open">` contains named `<slot>`s with fallback content, then stream later elements with a `slot` attribute; the browser projects each into its slot, so "the html is in the order it was sent - not the order it was rendered in". Limits: shadow DOM style encapsulation "will be a blocker for some", and Safari buffers roughly 512 bytes before rendering streamed content — [Lamplight Dev, streaming HTML out of order without JavaScript (10 Jan 2024, updated 29 Sep 2024)](https://lamplightdev.com/blog/2024/01/10/streaming-html-out-of-order-without-javascript/)
- Declarative partial updates (Chrome post published 19 May 2026, updated 8 Sep 2026): a placeholder is a processing instruction, `<?marker name="placeholder">`, or a range, `<?start name="x">Loading...<?end>`; a later `<template for="placeholder">…</template>` replaces it with no script. A template can end with a fresh `<?marker name="results">` to allow repeated appends — [Chrome: declarative partial updates](https://developer.chrome.com/blog/declarative-partial-updates)
- Support: `<template for>` is in Chrome and Edge 150; Firefox and Safari do not support it. It "can only update processing instructions within the same parent element"; placing it directly in `<body>` gives it the whole document. A `template-for-polyfill` npm package covers common cases — [Chrome: declarative partial updates](https://developer.chrome.com/blog/declarative-partial-updates)
- The Chromium "Intent to Ship: Out of order streaming" thread is dated 26 May 2026; the spec work is whatwg/html PR 11818; a TAG review (issue 1134) opened 12 Aug 2025; Gecko and WebKit positions were "No signal" in March 2026 (secondary summary of the threads) — [blink-dev intent to ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/eAUPFR-sloc), [TAG design review 1134](https://tag-github-bot.w3.org/gh/w3ctag/design-reviews/1134)
- New HTML insertion and streaming methods: `setHTML`, `replaceWithHTML`, `beforeHTML`, `prependHTML`, `appendHTML`, `afterHTML`, each with a `stream…` twin and `Unsafe` variants; for example `response.textStream().pipeTo(el.streamHTMLUnsafe())`, and `setHTMLUnsafe(html, {runScripts: true})`. The page's text says they are testable from Chrome 148 behind a flag and "planned for launch in Chrome 155", while its support badges show 157; `textStream()` is badged Chrome 151. The `html-setters-polyfill` "does not stream, and instead buffers" — [Chrome: declarative partial updates](https://developer.chrome.com/blog/declarative-partial-updates)
- `Element.moveBefore()` moves a node without removing it, preserving animation state, `<iframe>` loading state, `:focus`/`:active`, fullscreen, popover and modal dialog state; custom elements get `connectedMoveCallback()`. MDN marks it limited availability, not Baseline — [MDN moveBefore](https://developer.mozilla.org/en-US/docs/Web/API/Element/moveBefore)
- TC39 Signals is still Stage 1. Before Stage 2 the champions plan to "Develop multiple production-grade polyfill implementations", integrate into many frameworks, and be "especially conservative". The API is `Signal.State`, `Signal.Computed` and `Signal.subtle.Watcher`, with no built-in `effect()` — [tc39/proposal-signals](https://github.com/tc39/proposal-signals)
- Carniato on adopting platform APIs: standards are hard for frameworks to adopt until all major browsers support them — [Carniato, Heading into 2026, comment thread](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)
- htmx 4 chose `fetch()` partly to stream fragments as they arrive, and morph swaps (an improved idiomorph) are now in core — [htmx 4.0.0 announcement](https://four.htmx.org/announcements/2026-08-28-htmx-4.0.0-is-released)

### Inferences

- A new framework should emit a streaming format that can target either mechanism from the same server code: `<?marker>` + `<template for>` where supported, hidden element + inline script elsewhere. The polyfill makes the declarative form the natural canonical output.
- `streamHTMLUnsafe()` fed by `fetch` gives client-side navigation the same streaming parser the first load has, which removes one reason frameworks ship their own DOM patcher. It is Chromium-only in 2026.
- `moveBefore` matters for morph-style updates (Turbo, htmx 4, Datastar): reordering no longer resets iframes, focus or animations where it is available.
- Signals will not be a platform primitive in the planning horizon of a framework started now; pick or write a signals library and keep it swappable.

### Gaps

- DOM Parts status in 2026 was not found.
- `Document.parseHTMLUnsafe` and whether the new methods reached the WHATWG HTML standard were not confirmed; the Chrome page says only that they are "in the process of being added".
- Exact Chrome, Firefox and Safari versions for `moveBefore` were not readable from MDN's compatibility table.
- The explainer itself ([WICG declarative partial updates](https://github.com/WICG/declarative-partial-updates)) was not opened; syntax above is from Chrome's developer post.
- Marko's own description of its in-order and out-of-order streaming (`<await>`, `<try>` with placeholders) was not read from a primary page.

## 5. Client payload: hello-world and realistic sizes, and the smallest viable interactive runtime

### Takeaway

Measured on 2026-12-09, a button counter costs about 0.1 kB as a vanilla custom element, about 1.8 kB in Marko 6 (compiled module, lower bound), about 2.1 kB for the Qwik 2 loader before any handler, about 5 kB in Preact or Lit, about 10 kB in Svelte 5 or Solid 2, about 20 kB in Vue, and about 58 kB in React 19.3, all Brotli. The attribute-driven libraries sit between 12 and 23 kB regardless of page content. The median mobile page ships 646 kB of JavaScript.

### Cited Findings

Method for rows marked "measured": packages installed from npm on 2026-12-09; a one-button counter written per framework; bundled with Rolldown (`minify: true`, production conditions, `NODE_ENV=production`); compressed with gzip level 9 and Brotli quality 11. Script-tag libraries are the shipped minified file. One build tool, one app: indicative only.

| Runtime (version) | min | gzip | Brotli | Basis |
|---|---|---|---|---|
| Vanilla custom element | 156 B | 151 B | 102 B | measured; no dependency |
| Marko 6.5.6, compiled counter module | 3,960 B | 2,009 B | 1,835 B | measured; `output: "dom"`, no page bootstrap, so a lower bound — [npm marko](https://www.npmjs.com/package/marko) |
| Qwik 1.20.5 `qwikloader.js` | 3,100 B | 1,639 B | 1,416 B | measured — [npm @builder.io/qwik](https://www.npmjs.com/package/@builder.io/qwik) |
| Qwik 2.0.0-rc.6 `qwikloader.js` | 5,288 B | 2,415 B | 2,132 B | measured — [npm @qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core) |
| Qwik 2.0.0-rc.6 `preloader.mjs` | 6,981 B | 2,797 B | 2,520 B | measured — [npm @qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core) |
| idiomorph 0.8.0 | 10,587 B | 3,770 B | 3,377 B | measured — [npm idiomorph](https://www.npmjs.com/package/idiomorph) |
| Datastar core bundle 0.21.4 | 11,641 B | 4,370 B | 4,017 B | measured — [npm @starfederation/datastar](https://www.npmjs.com/package/@starfederation/datastar) |
| Preact 11.3.0 + hooks counter | 12,993 B | 5,459 B | 4,976 B | measured — [npm preact](https://www.npmjs.com/package/preact) |
| Lit 3.3.3 counter | 15,287 B | 5,748 B | 5,201 B | measured — [npm lit](https://www.npmjs.com/package/lit) |
| Hono 5.0.0 `hono/jsx/dom` counter | 15,965 B | 6,805 B | 6,207 B | measured — [npm hono](https://www.npmjs.com/package/hono) |
| petite-vue 0.4.1 | 16,901 B | 7,053 B | 6,513 B | measured — [npm petite-vue](https://www.npmjs.com/package/petite-vue) |
| Preact 11.3.0 + `@preact/signals` 2.11.4 counter | 20,488 B | 8,037 B | 7,314 B | measured — [npm @preact/signals](https://www.npmjs.com/package/@preact/signals) |
| Solid 2.0.5 counter, `render` | 26,635 B | 10,821 B | 9,946 B | measured, compiled with `babel-preset-solid` 1.9.19 (the only version that installed), so unverified against the 2.0 compiler — [npm solid-js](https://www.npmjs.com/package/solid-js) |
| Solid 2.0.5 counter, `hydrate` | 43,727 B | 16,935 B | 15,513 B | same caveat |
| Svelte 5.60.2 counter, `mount` | 29,605 B | 11,470 B | 10,431 B | measured — [npm svelte](https://www.npmjs.com/package/svelte) |
| Svelte 5.60.2 counter, `hydrate` | 30,146 B | 11,674 B | 10,629 B | measured |
| Datastar full bundle 0.21.4 | 34,326 B | 12,662 B | 11,567 B | measured — [npm @starfederation/datastar](https://www.npmjs.com/package/@starfederation/datastar) |
| htmx 4.0.2 | 37,477 B | 13,433 B | 12,043 B | measured — [npm htmx.org](https://www.npmjs.com/package/htmx.org) |
| htmx 2.0.11 | 52,182 B | 16,882 B | 15,259 B | measured — [npm htmx.org](https://www.npmjs.com/package/htmx.org) |
| Alpine 3.17.6 `cdn.min.js` | 55,969 B | 19,903 B | 18,036 B | measured — [npm alpinejs](https://www.npmjs.com/package/alpinejs) |
| Vue 3.6.0-rc.18 counter (VDOM runtime, Options API flagged off) | 60,065 B | 22,801 B | 20,518 B | measured — [npm vue](https://www.npmjs.com/package/vue) |
| Turbo 8.0.23 (minified here with esbuild) | 93,799 B | 25,693 B | 22,569 B | measured — [npm @hotwired/turbo](https://www.npmjs.com/package/@hotwired/turbo) |
| htmx 4.0.2 `htmax` (core plus popular extensions) | 79,517 B | 26,549 B | 23,479 B | measured — [npm htmx.org](https://www.npmjs.com/package/htmx.org) |
| React 19.3.1 + react-dom counter | 220,154 B | 67,741 B | 58,184 B | measured — [npm react-dom](https://www.npmjs.com/package/react-dom) |
| Qwik 2.0.0-rc.6 `core.min` (loaded on first interaction that needs it) | 164,633 B | 57,575 B | 50,350 B | measured; Qwik 1.20.5 core.min is 71,568 B min, 24,766 B Brotli — [npm @qwik.dev/core](https://www.npmjs.com/package/@qwik.dev/core) |

- Vendor claims that differ from the table: Hono says its counter is "only 2.8KB with Brotli compression, but 47.8KB for React"; this session measured 6.2 kB for Hono 5.0.0 and 58.2 kB for React 19.3.1, so the docs figure likely predates current versions or uses different settings — [Hono JSX DOM guide](https://hono.dev/docs/guides/jsx-dom)
- Datastar's site states "a single 12.52 KiB file" (compression unstated), close to the 12.7 kB gzip measured for the 0.21.4 full bundle; npm's `latest` tag points at 1.0.0-beta.11, which was not the version installed — [Datastar home page](https://data-star.dev/)
- htmx 4 is reported at "around 14KB" by InfoQ and about 16 kB by another article; this session measured 13.4 kB gzip for 4.0.2 — [InfoQ on htmx 4](https://www.infoq.com/news/2026/09/htmx-4-released/)
- Qwik: JS required before `load` in a starter app is 9,048 B (loader and preloader) in v2 against 59,435 B in v1; after one click v2 fetched two more files totalling 940 B. The documentation's "about 1 kb minified" Qwikloader figure predates the measured 3,100 B (v1) and 5,222 B (v2) — [Classmethod Qwik 2 RC analysis (2026-10-02)](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)
- Solid: 2.0.5 release notes say "An app with stores ships about 0.65 to 1.3 KB less brotli" after a signals change — [solidjs/solid releases](https://github.com/solidjs/solid/releases)
- Marko: fully static routes ship zero JavaScript since May 2026, when no template needs client initialisation (secondary summary of the newsletter) — [Marko in May 2026](https://markojs.com/docs/newsletter/may-2026)
- Field baseline: in the 2025 Web Almanac the median page loads 646 kB of JavaScript on mobile and 708 kB on desktop (compressed), with a 90th percentile of 1,910 kB and about 2,003 kB; median JS requests are 22 mobile and 23 desktop; median total page weight is 2,164 kB mobile (trend data through July 2025) — [Web Almanac 2025, Page Weight](https://almanac.httparchive.org/en/2025/page-weight)

### Inferences

- The floor for "interactive with a framework" is about 2 kB (Marko 6 compiled output, or a Qwik-style loader), and that floor is only reachable with a compiler that emits per-template code against tree-shaken helpers. Runtime-interpreted libraries (Alpine, htmx, Datastar) cannot go below roughly 10 to 18 kB because the whole interpreter ships.
- Qwik's loader is small but its on-demand core is not (about 50 kB Brotli in 2.0 RC): resumability defers the cost, it does not remove it. Marko's approach removes it.
- Solid's `hydrate` build is about 5.5 kB Brotli heavier than its `render` build in this test, whereas Svelte's differs by 0.2 kB. Hydration support is a size cost that varies a lot by design.
- A budget of under 5 kB Brotli for a counter, and zero for static pages, would place a new framework alongside Preact and Lit and behind only Marko.

### Gaps

- No "realistic app" size comparison (for example a RealWorld or HackerNews clone) dated 2025 or 2026 was found; only hello-world-class numbers are offered.
- The Marko figure excludes the page bootstrap and resume walker a real page loads; a true page-level number needs a `@marko/vite` build.
- The Solid figures used a 1.9 compiler preset against the 2.0 runtime and may be off.
- Vue Vapor counter size was not measured (the published Vapor-capable browser build is 107 kB gzip unshaken, which is not representative); a third-party "33 kB to 21 kB" claim is unverified.
- The Web Almanac 2025 JavaScript chapter URL returned 404, and the Chrome UX Report Core Web Vitals Technology Report by framework was not consulted, so no per-framework INP or LCP pass rates are given.

## 6. Server-driven UI versus client-driven UI, and the role of round-trip time

### Takeaway

Server-driven HTML wins whenever the interaction needs the server anyway (reads, writes, navigation) and loses for interactions that are pure client state (typing, dragging, toggles), where it adds one round trip. No source found quantifies the crossover, so the claim that a server under 20 ms away makes server-driven UI feel instant is an inference from latency arithmetic, not a published result.

### Cited Findings

- LiveView's model: a stateful server process per connected view, updates pushed "as diffs", automatic reconnect that re-runs `mount/3` and `handle_params/3`. Client-only concerns are handed to client-side hooks and JS commands, which is an acknowledgement that some interactions should not round-trip — [Phoenix.LiveView docs](https://phoenix-live-view.hexdocs.pm/Phoenix.LiveView.html)
- Turbo 8 reduces server-driven updates to one idea: the server broadcasts "refresh", the client re-fetches the page and morphs the DOM, preserving scroll and `data-turbo-permanent` elements — [Turbo page refreshes](https://turbo.hotwired.dev/handbook/page_refreshes)
- htmx 4 streams fragments over `fetch()`, SSE, WebSockets or `multipart/mixed`, and ships an `hx-preload` extension, which is the standard mitigation for round-trip latency (start the request before the click completes) — [htmx 4.0.0 announcement](https://four.htmx.org/announcements/2026-08-28-htmx-4.0.0-is-released)
- Datastar combines server-pushed DOM patches over SSE with client-side signals in attributes, so trivial state stays local while the server owns everything else — [Datastar home page](https://data-star.dev/)
- Marko's experimental persisted pages are a compiled version of the same idea: on navigation "the server sends only changed values, and the browser patches the live page without an HTML diff" — [Marko in August 2026](https://markojs.com/docs/newsletter/august-2026)
- Carniato places islands and RSC in the server-driven camp, "more like classic Multi-Page applications in the way they view navigation and mutation", and contrasts them with isomorphic-first frameworks where "the core of the application code [is] running in both environments" — [Carniato, Heading into 2026](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)
- The cost islands pay for server-driven navigation: "islands means server rendering each page on navigation", losing client state unless extra machinery preserves it — [Carniato, Why Efficient Hydration is so Challenging](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)
- Next.js attacks navigation latency from the client-driven side with prefetching stages: links prefetch cached UI when visible, and `await navigation()` defers costly parts until the real navigation — [Next.js 16.4 post](https://nextjs.org/blog/next-16-4)
- Server compute is the other half of the latency: Theo Browne's 2025 runs showed means of 0.11 to 1.9 s for SSR-heavy synthetic pages, dominated by CPU work and stream handling, not network — [Vercel Fluid compute benchmark results](https://vercel.com/blog/fluid-compute-benchmark-results), [Cloudflare: unpacking Workers CPU benchmarks](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)

### Inferences

- Latency arithmetic (this researcher's reasoning, not a cited result): a server-driven interaction costs one round trip plus server render plus patch. With a 20 ms round trip and a few milliseconds of render, the total stays inside one or two animation frames past the roughly 100 ms threshold usually treated as "instant". At 150 ms round trip (a single distant origin) it does not. Edge placement therefore changes which interactions can be server-driven, but only if the data is also near the edge; a 20 ms hop to a Worker that then waits 150 ms on a distant database gains nothing.
- The designs that survive bad networks all keep a small client-side reactive layer for local state (LiveView JS commands, Datastar signals, Alpine beside htmx). A framework that is server-driven by default should make that local layer first-class, not an escape hatch.
- Stateful server-driven UI (LiveView) needs a long-lived process per client. On Workers that maps to Durable Objects, not to stateless isolates; the stateless variants (htmx, Turbo refresh-and-morph) map to plain Workers.
- Optimistic UI is the client-driven answer to the same latency. Carniato lists "granular Optimistic UI" among the patterns now shared across isomorphic frameworks, so a server-driven framework without an optimistic story will feel slower than its competitors on poor connections even if it is faster on good ones.

### Gaps

- No published measurement was found that compares interaction latency (INP or time-to-visible-update) for LiveView, htmx or Turbo against an SPA at controlled round-trip times.
- No primary source was found for LiveView's static/dynamic template split and diff wire format; the module docs describe diffs only in general terms.
- No source was found on round-trip budgets specific to edge-hosted server-driven UI; the 20 ms argument above is reasoning only.

## 7. Server functions, RPC patterns and data-loading waterfalls

### Takeaway

Compiler-extracted server functions are now universal, and the frontier is what happens after a mutation: SvelteKit, Solid and TanStack Start return refreshed query data in the mutation's own response ("single-flight"), while React and Next.js re-render Server Components and stream promises to the client. Waterfalls are avoided by hoisting or deduplicating reads (loaders, batched queries, cached `'use cache'` functions) and by starting promises on the server without awaiting them.

### Cited Findings

- Carniato's 2026 list of patterns that have spread from SolidStart to TanStack Start and SvelteKit: "Out-of-order streaming, Server Functions, granular Optimistic UI, and Single-Flight mutations". He predicts async-first design "will be considered table stakes for frameworks" within a couple of years — [Carniato, Heading into 2026](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)
- React: `"use server"` marks Server Functions. A Server Component can start a promise without awaiting it and pass it to a client component, which reads it with `use()`; "This will Suspend on the client, without blocking the `note` content from rendering" — [React Server Components reference](https://react.dev/reference/rsc/server-components)
- Next.js: `'use cache'` on an async function or component is "a component-level version of the Cache-Control HTTP header"; cached and request-time parts stream "in a single response". Parallel reads use `Promise.all` inside the component — [Next.js 16.4 post](https://nextjs.org/blog/next-16-4)
- SvelteKit remote functions: a `query` is deduplicated and cached while in use; `query.batch` "batches requests that happen within the same macrotask" to solve n+1; `query.live` takes an async generator and keeps clients connected; `form` works without JavaScript and is progressively enhanced; `command` can be called from anywhere but not during render — [SvelteKit remote functions](https://svelte.dev/docs/kit/remote-functions)
- SvelteKit single-flight mutation: a `form` or `command` handler can call `refresh()` on queries server-side, and the refreshed data returns in the same response, avoiding a second round trip — [SvelteKit remote functions](https://svelte.dev/docs/kit/remote-functions)
- Svelte coordinates async updates so the UI never shows a half-applied state, and `fork()` lets the router run a navigation's async work speculatively and then `commit()` or `discard()` it — [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions)
- Solid 2.0: any computation can return a promise or async iterator; server functions live in core; `live()` streams a server function over a persistent connection; optimistic writes revert when the action settles — [Solid 2.0.0 release notes](https://newreleases.io/project/github/solidjs/solid/release/solid-js@2.0.0), [solidjs/solid releases](https://github.com/solidjs/solid/releases)
- TanStack Start: `createServerFn` builds same-origin RPC endpoints; the build "swaps server implementations for stubs in client bundles"; each takes one validated `data` argument; functions can be called from loaders, components or other server functions, can stream typed data, and "Server functions can return Server Components" — [TanStack Start server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions)
- Qwik 2: route loaders get their own JSON endpoints with `cacheControl` and `eTag`, `<Link>` can prefetch data on hover, and `useComputed$` accepts async functions (secondary) — [InfoQ on Qwik 2](https://infoq.com/news/2026/11/quik-2-streaming)
- Astro server islands are a per-component data-loading boundary: each island fetches independently in parallel, so a slow one does not delay the others, at the cost of one request per island — [Astro server islands guide](https://docs.astro.build/en/guides/server-islands/)
- Serialisation is the hidden cost of every RPC and RSC design: a `JSON.parse` reviver in React's Flight client was a measured hotspot, fixed in February 2026 for about a 75% speedup in chunk deserialisation — [Platformatic React SSR framework benchmark](https://blog.platformatic.dev/react-ssr-framework-benchmark-tanstack-start-react-router-nextjs)
- Marko Run added HTTP `QUERY` support and returns 400, 413 and 415 for malformed, oversized and unsupported bodies; `HEAD` on a `GET` route skips template execution — [Marko in August 2026](https://markojs.com/docs/newsletter/august-2026)

### Inferences

- The cleanest model on offer in 2026 is SvelteKit's four-way split (query, form, command, prerender) with schema validation at the boundary and server-declared refreshes. It is small, typed, progressive-enhancement friendly and already includes batching and live queries.
- "Async in the reactive graph" (Solid 2, Svelte async) removes the need for a separate resource or loader primitive: a derived value that awaits a server function is the loader. A new framework can skip route loaders entirely if its reactivity handles promises and its SSR streams them.
- Single-flight mutations need the server to know which reads a client currently holds, or the mutation to declare what it invalidates. The server-declared form is simpler and works without JavaScript.
- A serialisation format should be chosen for parse speed as much as expressiveness; reviver-based JSON was a real throughput limiter in React.

### Gaps

- Solid's and SolidStart's documentation pages on actions and single-flight mutations returned 404 at the URLs tried, so the mechanism (streaming updated query data in the action response) is not cited from a primary Solid page.
- TanStack Start's page does not state how its loaders run isomorphically or avoid waterfalls; that part of the question is unanswered for TanStack.
- Remix/React Router loaders and `defer` were not researched in this session.
- The client-requested refresh part of SvelteKit's single-flight section was beyond the portion of the page read.
