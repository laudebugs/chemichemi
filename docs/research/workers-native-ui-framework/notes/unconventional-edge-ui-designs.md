# Unconventional edge UI designs and prior art for a Workers-native UI framework

Research date: 9 December 2026. Every number carries the date of its source.

How to read the evidence labels:

- **[opened]** means I opened the page in this session and read the claim there.
- **[snippet]** means the claim comes from a search-result excerpt; I did not open the page. Treat it as unconfirmed until someone opens it.
- **Analysis** marks my own feasibility reasoning. It is not a sourced fact.
- Items I remember from training but did not re-verify are listed under Gaps, never under Cited Findings.

## 1. Edge composition and fragment caching (ESI, HTMLRewriter, PPR, server islands, fragments)

### Takeaway
The "cached static shell first, dynamic holes streamed after" design is well specified (Next.js publishes a platform guide for it) and Cloudflare now has the pieces to do it inside one Worker, but I found no published TTFB measurement of it on Workers. The only hard number found is a 21 ms static-shell load in an Astro demo on Vercel (June 2024).

### Cited Findings

Next.js Partial Prerendering (PPR):

- At build time Next.js produces, per PPR route, a static HTML shell with Suspense fallbacks, an opaque `postponedState` string, and an RSC payload for the static parts. At request time "the shell is served immediately and dynamic portions are rendered and streamed". Doc last updated 2026-03-30. [opened] — [Next.js PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)
- The guide describes a "CDN shell + origin compute" mode: the CDN serves the cached shell, sends a resume request to the origin "ideally in parallel with streaming the shell", and "concatenates the shell and dynamic content into a single streaming response". It states "This requires the CDN to support a mechanism for combining cached and dynamic content in a single streaming response" and "The static shell TTFB drops to edge latency". [opened] — [Next.js PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)
- "For the lowest possible latency, the shell can be served from edge storage (for example, a KV store populated during `onBuildComplete`) rather than from a CDN cache." [opened] — [Next.js PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)
- The resume protocol is a POST with header `next-resume: 1` and the `postponedState` as the body; the handler then renders only the deferred Suspense boundaries. Shell and postponed state "must be stored and updated atomically"; a mismatched pair "will produce incorrect dynamic content". If the state is missing or stale the platform should fall back to a full render. [opened] — [Next.js PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)

PPR on Workers:

- A community demo, `react-ppr-workers`, "immediately streams a prerendered html app shell" from a Worker near the user, then lets a Worker near the database render the rest with out-of-order streaming. [snippet] — [ecosyste.ms listing for threepointone/react-ppr-workers](https://awesome.ecosyste.ms/projects/github.com%2Fthreepointone%2Freact-ppr-workers)
- A write-up titled "Partial Prerendering for Everyone with Cloudflare Workers" describes React `prerender()` plus `resumeToPipeableStream()`, with the shell streamed by an edge Worker and Smart Placement keeping the data-side Worker near the database. The page I could open is an aggregator's AI summary, not the original; it gives no author, no firm date and **no measured numbers**. [opened, secondary] — [engineered.at summary](https://engineered.at/articles/partial-prerendering-for-everyone-with-cloudflare-workers)

HTMLRewriter as the stitching layer:

- HTMLRewriter is a streaming parser; Cloudflare's launch post says "Because HTMLRewriter streams responses directly to users, our code can make changes on-the-fly without incurring a giant TTFB speed penalty". [snippet] — [Introducing HTMLRewriter](https://blog.cloudflare.com/introducing-htmlrewriter)
- Cloudflare's "SPA shell with bootstrap data" example starts the API fetch first, then fetches the shell from static assets, and injects the data from a handler on `<body>`; the example notes HTMLRewriter streams the `<head>` to the browser right away while the data promise is awaited inside the handler. [snippet] — [Workers example: SPA shell](https://developers.cloudflare.com/workers/examples/spa-shell)
- A 2025-01-31 changelog entry covers streaming content into HTMLRewriter replacements. [snippet, title only] — [Changelog: HTMLRewriter streaming](https://developers.cloudflare.com/changelog/2025-01-31-html-rewriter-streaming/)

Workers Cache (new in 2026, changes the design space):

- Published 2026-07-06. Workers Cache is a regionally tiered cache in front of a Worker, enabled with `"cache": { "enabled": true }` in the Wrangler config and driven by standard `Cache-Control`. "On a cache hit, your Worker doesn't run at all." Available "to every Worker on any plan". [opened] — [Your Worker can now have its own cache in front of it](https://blog.cloudflare.com/workers-cache/)
- It supports `stale-while-revalidate` (stale copy served at once, Worker refreshes in the background, response carries `Cf-Cache-Status: UPDATING`), `Vary` variants, purge by tag from code (`ctx.cache.purge({ tags: [...] })`), and per-entrypoint caching. Cache keys include entrypoint, path, query string and `ctx.props`. An `Authorization` header triggers an automatic bypass. [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- Pricing: a cache hit costs the standard request charge with no CPU time billed; there is no separate SKU or per-GB fee. Once caching is enabled, "worker-to-worker invocations" are also billed at the standard request rate. [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- The same post says Cloudflare's network is "within ~50ms" of about 95% of Internet users (2026-07-06). It gives no cache-hit latency figure. [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- Asynchronous stale-while-revalidate for the Cloudflare cache shipped per a 2026-02-26 changelog entry. [snippet] — [Changelog: async stale-while-revalidate](https://developers.cloudflare.com/changelog/post/2026-02-26-async-stale-while-revalidate)

Astro server islands:

- Announced 2024-06-13. A component marked `server:defer` is skipped in the initial render; the static page with placeholder content is CDN-cacheable; the island is "rendered as a separate HTTP request" and is not streamed with the page. The prototype's static shell loaded in "21ms, in this example running on Vercel" (single demo, not a benchmark). [opened] — [Astro: Server Islands](https://astro.build/blog/future-of-astro-server-islands/)
- Island data is fetched with GET so standard `Cache-Control` applies to each island. [snippet] — [Astro docs: server islands](https://docs.astro.build/en/guides/server-islands/)
- An Astro roadmap proposal describes fragment caching where props form the cache key and slots render fresh, and notes that several of the largest Astro deployments already do this by hand ("render a fragment, stash the HTML in a KV or blob store"). It is a proposal, not shipped. [snippet] — [withastro/roadmap discussion 1405](https://github.com/withastro/roadmap/discussions/1405)
- Anecdotal only: one guide reports Astro 4.15 on CloudFront + Lambda@Edge with a 94% cache-hit rate for static pages, 72% for island data, and 150 ms added TTFB on a miss, methodology unclear. [snippet, low reliability] — [Markaicode guide](https://markaicode.com/architecture/astro-production-system-design-architecture/)

Cloudflare fragment piercing and Web Fragments:

- Published 2022-11-17. A Gateway Worker sends HTML with an empty legacy-app root plus server-rendered fragments as top-level siblings, so fragments are interactive before the legacy app boots; when the legacy app renders, each fragment's DOM is moved into its outlet "without causing any visual side effects, or loss of client-side state". The post reports **no** LCP/TTI numbers. [opened] — [Incremental adoption of micro-frontends with Cloudflare Workers](https://blog.cloudflare.com/fragment-piercing/)
- The successor `web-fragments` package (v0.7.0 at time of search) isolates each micro-frontend's client JS in a separate JavaScript context while sharing one DOM document, navigation and history. [snippet] — [web-fragments on npm](https://www.npmjs.com/package/web-fragments)

ESI (Edge Side Includes):

- Fastly's VCL ESI supports only `include`, `comment` and `remove`, and its docs warn that many ESI tags in one document are "often a performance bottleneck" because each include is a new request. [snippet] — [Fastly: Using Edge Side Includes](https://docs.fastly.com/guides/performance-tuning/using-edge-side-includes)
- Fastly later reimplemented ESI for its Compute platform as a JavaScript `TransformStream` (`EsiTransformStream`) applied directly to the response stream, so the upstream body is not buffered. [snippet] — [Fastly: a modular ESI component for JavaScript Compute](https://www.fastly.com/blog/a-modular-edge-side-includes-component-for-javascript-compute)
- A Drupal ESI module page states that open-source Varnish fetches fragments sequentially and that the edge waits for all fragments before sending, so one slow fragment delays the whole page. Secondary source; not checked against Varnish docs. [snippet] — [Drupal ESI issue page](https://www.drupal.org/i/3636247)

### Inferences
- Analysis: the lesson from ESI is that include-count and serial fetching were the bottleneck, and that the stream-transform form (Fastly's `EsiTransformStream`, Cloudflare's HTMLRewriter) is what removed the buffering. A Workers-native framework should therefore start all hole fetches before writing the first shell byte and never wait on hole N before requesting hole N+1.
- Analysis: Workers Cache answers "whole page is cacheable" (Worker does not run at all on a hit). The shell-plus-holes case still needs the Worker to run on every request, so the shell must come from somewhere the Worker reads cheaply: a build-time module constant, static assets, KV, or the Cache API. A build-time constant inside the Worker bundle avoids any I/O before first byte, which the Next.js guide's "edge storage" suggestion only approximates.
- Analysis: because Workers Cache keys include the entrypoint and `ctx.props`, and worker-to-worker calls are billed as requests once caching is on, a framework could plausibly expose each cacheable fragment as its own cached entrypoint and call it over a service binding, getting ESI-style fragment caching with tag purge and no custom cache code. Whether a service-binding call actually passes through Workers Cache is implied by the billing sentence, not stated; it must be tested.
- Analysis: HTMLRewriter is not required when the framework owns the template. A compiled template already knows where the holes are, so the Worker can write shell chunk, hole, shell chunk directly. HTMLRewriter is the right tool only for stitching HTML the framework did not compile (legacy origins, third-party fragments).
- Analysis: Astro's design (island as a separate GET after load) trades one extra round trip and a client script for perfect shell cacheability; PPR's design (one streamed response) avoids the extra round trip but needs the edge to run on every request. On Workers the second costs almost nothing extra, so single-response streaming is the natural default and separate-GET islands the fallback for shells served from Workers Cache.

### Gaps
- No published TTFB measurement of a PPR-style shell flush on Cloudflare Workers was found. The only shell-timing number is Astro's 21 ms Vercel demo (2024). This needs a first-party benchmark.
- I did not find whether OpenNext or vinext on Cloudflare implement the PPR resume protocol; the Next.js guide names no platform.
- Akamai ESI history, Vercel's own PPR measurements, and Netlify equivalents were not researched in this session.
- The original `react-ppr-workers` repository and the original "PPR for everyone" article were not opened; details above come from a listing and an aggregator summary.
- The fragment-piercing post gives no numbers, and I found no later Cloudflare case study with measured Core Web Vitals for Web Fragments.

## 2. Stateful edge UI: server-held state with diffs over WebSocket on Durable Objects

### Takeaway
The economics now work: with the WebSocket Hibernation API, Cloudflare's own worked example prices 10,000 mostly idle connections at about $20.65 a month. RedwoodSDK and the Agents SDK both ship server-authoritative state sync over Durable Object WebSockets, but I found no LiveView-style "server diffs HTML" framework for Durable Objects.

### Cited Findings

Cost and hibernation (pricing page last modified 2026-11-13):

- Durable Object requests: 1 million/month included on Paid, then $0.15 per million. Duration: 400,000 GB-s/month included, then $12.50 per million GB-s, billed on 128 MB allocated regardless of use. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- Opening a WebSocket counts as one request; for billing, 20 incoming messages count as one request; outgoing messages and protocol pings are free; messages answered by `setWebSocketAutoResponse()` incur no duration charge. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- Calling `accept()` on a WebSocket bills duration for the whole connection time; the Hibernation API avoids this once handlers finish. Idle objects eligible for hibernation are not billed for duration. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- Worked example 4 (Hibernation API): 100 objects x 100 hibernatable connections, each client sending 1 message a minute, 10 ms handler time: $3.15 requests + $12.50 duration, **$20.65/month** including the $5 minimum. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- Worked example 3 (no hibernation, one client per object, 1 message a second, always active): 100 objects cost **$419.30/month**, of which $412.50 is duration. Worked example 2 (100 objects x 50 connections, non-hibernating, 8 h/day): $142.95/month. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- When an event reaches a hibernated object, the runtime re-runs the constructor, so the docs advise minimal constructor work. [snippet] — [Durable Objects: Use WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets)
- A Durable Object holding an outbound WebSocket to an external service cannot hibernate. [snippet] — [workerd issue 4864](https://github.com/cloudflare/workerd/issues/4864)

Existing server-authoritative UI on Durable Objects:

- RedwoodSDK documents built-in realtime over WebSockets and Durable Objects; setup registers a Durable Object class in `wrangler.jsonc` and a realtime route. The older realtime API is marked deprecated; a newer experimental `useSyncedState` hook provides shared state with the server as source of truth. [snippet; my fetch of the first URL returned 404, so these pages may have moved] — [RedwoodSDK realtime docs](https://docs.rwsdk.com/core/realtime), [experimental realtime](https://docs.rwsdk.com/experimental/realtime)
- Cloudflare Agents SDK: `this.setState()` validates, persists to the agent's embedded SQLite, broadcasts to all connected clients, then calls `onStateUpdate` asynchronously via `ctx.waitUntil`. The React hook `useAgent` re-renders on each update and lets a client call `agent.setState()` over the WebSocket. [snippet] — [Agents: store and sync state](https://developers.cloudflare.com/agents/api-reference/store-and-sync-state/), [Agents skills reference](https://developers.cloudflare.com/.well-known/skills/agents-sdk/references/state-scheduling.md)

LiveView latency evidence:

- Fly.io's guidance for LiveView: under 100 ms for the whole round trip "is probably fine for a like button"; "If you can keep things under 40ms for most users, you're doing good." Their fixes are client-side prediction ("the prediction might be wrong" and it adds complexity), moving servers closer (their demo ran 7 instances in 7 regions), and loading indicators, which "don't make interactions faster". The page shows no date or author. [opened] — [Fly.io: Low Latency LiveView](https://fly.io/blog/low-latency-liveview/)

Datastar (SSE-driven server patches):

- Datastar's site states it is 14.4 KiB and "smaller than Alpine.js and htmx, yet provides the functionality of both". [snippet] — [data-star.dev](https://data-star.dev)

### Inferences
- Analysis: a Durable Object per session is the closest Workers analogue to a LiveView process, with one structural advantage (it is placed near its first caller rather than in a fixed region) and one structural cost (hibernation discards in-memory state, so a LiveView-style framework must rebuild the "last rendered tree" from SQLite or re-render on wake). Since the constructor re-runs on every wake, a diffing design that needs the previous render in memory fights the billing model; a design that sends idempotent fragment patches (Datastar-style "here is the new HTML for #id") does not.
- Analysis: Fly.io's 40 ms target and Cloudflare's "within ~50 ms of 95% of users" figure are the same order of magnitude, so server-held UI state is borderline acceptable for click feedback from the edge without optimistic updates, and comfortably acceptable for navigation and form submits. Anything drag-like or typing-like still needs client-side state.
- Analysis: the 20:1 message ratio and free outgoing messages make server-push patches nearly free; the cost driver is wall-clock duration while awake. A framework should therefore keep handlers short, avoid holding outbound sockets or pending I/O inside the session object, and prefer SSE from a stateless Worker when a page only needs server-to-client pushes.

### Gaps
- One targeted search found **no** "LiveView on Durable Objects" framework. Absence from one search is weak evidence; GitHub and Hacker News were not searched directly.
- Not researched this session (no sources opened): PartyKit/PartyServer details, Rails/Hotwire on Workers, TinyBase, LiveStore, Jazz, Automerge on Durable Objects, Electric on Durable Objects. From memory only, unverified: PartyKit was acquired by Cloudflare in 2024 and PartyServer underlies the Agents SDK; TinyBase ships a Durable Object synchronizer.
- No measured LiveView diff payload sizes were found; the Dashbit article on LiveView rendering optimisations was surfaced but not opened ([link](https://dashbit.co/blog/latency-rendering-liveview)).
- Per-object limits (concurrent WebSockets per object, memory, CPU per event) were not retrieved; they bound how many viewers one "page object" can serve.

## 3. Local-first / sync-engine UI versus edge-rendered UI

### Takeaway
Sync engines buy instant interactions after load at the price of first load: Zero 1.0's client is reported at 232 KB gzipped and has no SSR. SQLite-in-Durable-Objects makes a per-user or per-tenant authoritative store natural on Workers, but no mainstream sync engine was found running its server on Durable Objects.

### Cited Findings
- Zero 1.0 shipped in June 2026 (InfoQ, 2026-06-08) after nearly two years; the release notes call it "a very minor update" over 0.26.2. Architecture: a `zero-client` library in the app and a `zero-cache` service keeping a read-only replica of Postgres; ZQL queries run against the local cache first and authoritative results sync in the background. [opened] — [InfoQ: Zero reaches 1.0](https://infoq.com/news/2026/06/zero-version-1)
- Reported limits of Zero 1.0: Postgres only; views not synced; some column types unsupported; the client API does not let apps react to rejected updates; "Server-side rendering is not shipped and remains on the roadmap". Client bundle cited as 718 KB uncompressed, 232 KB gzipped (figure attributed to critics on Lobsters, relayed by InfoQ, June 2026). [opened] — [InfoQ: Zero reaches 1.0](https://infoq.com/news/2026/06/zero-version-1)
- Zero's own docs describe a server component that maintains a SQLite replica of the Postgres data. [snippet] — [Zero docs](https://zero.rocicorp.dev/docs)
- SQLite in Durable Objects (published 2024-09-26): SQLite runs as a library in the same thread as the application, so "A query can complete in microseconds" (no benchmark given). The post's N+1 illustration: with 5 ms network latency per query, 101 queries "will take 505ms". [opened] — [Zero-latency SQLite storage in every Durable Object](https://blog.cloudflare.com/sqlite-in-durable-objects)
- Writes do not block the application; an output gate "holds the response until all storage writes relevant to the response have been confirmed". A write is confirmed once three of five followers in different data centers acknowledge it. Point-in-time recovery covers the last 30 days. Storage was 1 GB per object in beta, 10 GB at general availability. One object is limited to a single thread. [opened] — [SQLite in Durable Objects post](https://blog.cloudflare.com/sqlite-in-durable-objects)
- SQLite storage billing (in force from January 2026): 25 billion rows read/month included then $0.001 per million; 50 million rows written/month included then $1.00 per million; 5 GB-month included then $0.20 per GB-month. Page last modified 2026-11-13. [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- Durable Object Facets (2026-04-13, open beta on Workers Paid) give dynamically loaded code its own isolated SQLite database inside a supervising Durable Object. [opened] — [Durable Objects in Dynamic Workers](https://blog.cloudflare.com/durable-object-facets-dynamic-workers)

### Inferences
- Analysis: the two models fail in opposite places. Edge rendering wins the first paint (HTML arrives with the first response, no 232 KB runtime before data shows) and loses on repeat interactions that need a round trip. A sync engine wins every interaction after load and loses the cold first visit and SEO unless it also server-renders, which Zero does not yet do.
- Analysis: a Workers-native framework can take the hybrid that general frameworks cannot assume: render the first page on the edge from the tenant's Durable Object SQLite (microsecond reads, no N+1 penalty), then optionally upgrade the open page to a live subscription on the same object. The object is both the SSR data source and the sync server, so there is no separate replica to keep consistent, which is the layer-stacking complaint raised against Zero.
- Analysis: the single-thread, 10 GB-per-object limits mean the sync unit must be small (user, document, workspace), which matches how Linear-style apps scope data but rules out one object per large tenant.

### Gaps
- Not researched this session: Linear's sync engine posts, ElectricSQL, Replicache, InstantDB, Convex, PowerSync, localfirst.fm. No claims about them are made here.
- No source found stating that Zero, Electric or any named sync engine runs its server tier on Durable Objects.
- No measured comparison of first-load time between a sync-engine app and an edge-rendered equivalent was found.

## 4. Compile-time tricks: static chunks, pre-encoding, precompressed stitching, partial evaluation, Wasm

### Takeaway
Stitching independently compressed segments is legal for gzip (multi-member) and zstd (concatenated frames) and possible with constraints for Brotli; tools exist (`gzjoin`, Go `gzipstreamwriter`, Rust `BroCatli`), but I found no web framework or CDN that ships "compression-aware templating", and browser behaviour for multi-member bodies was not verified. Copy and buffer churn, not string building, is where the one published Workers profile found waste.

### Cited Findings

Concatenating compressed segments:

- gzip: the GNU manual states multiple compressed files can be concatenated and `gunzip` extracts all members, while compressing everything at once compresses better. [snippet] — [GNU gzip manual, advanced usage](https://ftp.gnu.org/old-gnu/Manuals/gzip-1.2.4/html_node/gzip_5.html)
- zlib ships `gzjoin` (Mark Adler), which joins gzip files into a single member without recompressing and without recomputing the CRC from the data. It must decompress the inputs to find bit positions, and each joint removes at least 18 bytes of trailer/header and adds about three bytes. [snippet] — [zlib examples/gzjoin.c](https://goma.googlesource.com/zlib/+/v1.2.9/examples/gzjoin.c)
- A Go project, `gzipstreamwriter`, strips headers and trailers of pre-gzipped blobs and writes them into one stream with length and CRC fields updated, avoiding decompress/recompress. [snippet] — [ecosyste.ms listing for philipaconrad/gzipstreamwriter](https://awesome.ecosyste.ms/projects/github.com%2Fphilipaconrad%2Fgzipstreamwriter)
- zstd: RFC 8878 section 3.1: "Zstandard compressed data is made up of one or more frames. Each frame is independent and can be decompressed independently of other frames. The decompressed content of multiple concatenated frames is the concatenation of each frame's decompressed content." Section 3.1.2 adds skippable frames for user metadata. [opened] — [RFC 8878](https://www.rfc-editor.org/rfc/rfc8878.html)
- Brotli: the Rust `brotli` crate has a `concat` module (`BroCatli`) and a `catbrotli` binary. Its source comments show the constraints: "need to make sure that window sizes stay similar or get smaller"; the previous stream's final-metablock bits must be handled ("last two bits need to be set for the final metablock"); some inputs are "not valid bitstream for concatenation". The code realigns and copies at the bit level rather than recompressing (my reading of the source; not stated as a design goal on the page). [opened] — [brotli 8.0.2 src/concat/mod.rs](https://docs.rs/crate/brotli/8.0.2/source/src/concat/mod.rs)

Serving precompressed bytes from a Worker:

- workers-rs documents `EncodeBody::Manual`: the body "will be returned as-is, allowing to return pre-compressed data"; the matching `Content-Encoding` header must be set by the code. [snippet] — [worker crate: EncodeBody](https://docs.rs/worker/0.8.1/worker/enum.EncodeBody.html)
- Community answers report that without `encodeBody: "manual"` the runtime compresses again, producing gzip-in-gzip. [snippet, secondary] — [Stack Overflow mirror](https://dev.library.kiwix.org/content/stackoverflow_en_nopic_2021-08/questions/64836479/accessing-compressed-data-for-cloudflare-workers-sites)
- Cloudflare's compression docs say that on the Free plan content is compressed by default using Zstandard, and that Cloudflare asks origins for `accept-encoding: br, gzip`. [snippet] — [Cloudflare content compression](https://developers.cloudflare.com/speed/optimization/content/compression/)
- MDN lists `brotli`, `gzip`, `deflate` and `zstd` as `CompressionStream` formats; this is the web spec, not confirmation of what workerd ships. A workerd branch named "add brotli compression" exists. [snippet] — [MDN: CompressionStream()](https://developer.mozilla.org/docs/Web/API/CompressionStream/CompressionStream), [CodSpeed listing of the workerd branch](https://codspeed.io/cloudflare/workerd/branches/yagiz%2Fadd-brotli-compression)

Where SSR CPU actually went in a profiled Workers app (Cloudflare, 2025-10-14):

- Profiling OpenNext on Workers showed garbage collection taking "10-25% of the request processing time". Causes: a `pipeThrough()` path allocating 50 unused 2048-byte Buffers, a per-chunk copy of a 5 MB response on every request, `Buffer.concat` used only to read a length, and `Readable.toWeb(Readable.from(...))` adapter chains that double-buffered. [opened] — [Unpacking Cloudflare Workers CPU performance benchmarks](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Cloudflare recommended building a `ReadableStream` directly from chunks and using a byte stream with a 4096-byte `highWaterMark` so chunks coalesce. [opened] — [same post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Removing a 2017-era cap on V8's young generation gave "about a 25% boost" on the benchmarks; a V8 patch sped up `JSON.parse` with a reviver by roughly 33% (the Next.js benchmark called the reviver over 100,000 times per request). [opened] — [same post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- Two benchmark configuration mistakes changed results materially: the React SSR test did not set `NODE_ENV` so React ran in dev mode, and the Next.js test lacked `force-dynamic`. [opened] — [same post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)

Compiled templates:

- Marko's server compiler merges static template parts into a single string; the docs claim Marko "has topped the charts on JS framework SSR comparisons for nearly a decade" (self-reported, no linked results). [snippet] — [Why is Marko fast?](https://markojs.com/docs/explanation/why-is-marko-fast)
- Marko's June 2026 newsletter reports Marko 6 is now the default `marko` on npm and adds "compile-time attribute inlining" for faster server rendering. [snippet] — [Marko in June 2026](https://markojs.com/docs/newsletter/june-2026)

### Inferences
- Analysis (ranking the three codecs for stitching): zstd is the only one where concatenation is a normative decoder requirement with no bit surgery, so a build step can emit one zstd frame per static chunk and the Worker can interleave freshly compressed (or stored-uncompressed) frames for dynamic slots. gzip multi-member is legal for files, but HTTP `Content-Encoding: gzip` handling of multiple members by browsers is not something I verified; the safe gzip route is the `gzjoin`/`gzipstreamwriter` single-member approach, which needs a CRC-32 combine at request time. Brotli needs streams prepared for concatenation at build time under window-size rules.
- Analysis (cost of the trick): independently compressed chunks cannot reference each other, so the ratio is worse than whole-document compression, most of all for many small chunks. The trade is edge CPU saved against bytes added. It pays for large static chunks (a long shell, inlined CSS) and not for 40-byte fragments between slots; a compiler should coalesce small static runs into the dynamic stream.
- Analysis (a blocker to check first): the trick only works if Cloudflare's edge passes a Worker's hand-encoded body to the client untouched. `encodeBody: "manual"` covers the Worker runtime. Whether the edge then transcodes when the client's `Accept-Encoding` differs, and whether a Worker can see the client's real `Accept-Encoding`, were not verified.
- Analysis (pre-encoding to `Uint8Array`): I found no measurement of `TextEncoder` cost on Workers. The OpenNext profile suggests the larger win is structural: write pre-encoded static chunks straight into a byte stream with coalescing, with no intermediate strings, Buffers or adapter streams. Pre-encoding at build time gets this for free and makes the precompressed variant a drop-in swap of the same chunk table.
- Analysis: the dev-mode React and `force-dynamic` mistakes show that framework defaults dominate measured SSR cost. A framework with one production code path and no mode flags removes that class of error.

### Gaps
- **No prior art found for "compression-aware templating"** in a web framework or CDN (one search). I cannot say nobody has done it; I can say it is not prominent.
- Browser behaviour for multi-member gzip and multi-frame zstd under `Content-Encoding` was not verified. Browser support for `Content-Encoding: zstd` was not retrieved this session (from memory, unverified: Chrome and Firefox support it; Safari support is uncertain).
- Which `CompressionStream` formats workerd supports in December 2026 was not confirmed from a Workers docs page.
- No reliable benchmark of Rust/Wasm templating (Leptos, Askama, Maud via workers-rs) against JS string building on Workers was found. Two dev.to posts claiming 14.7x speedups cite nonexistent version names ("Workers 4.0", "Wasm 2.0") and were discarded. A repo that might help: [leaysgur/workers-benchmark](https://awesome.ecosyste.ms/projects/github.com%2Fleaysgur%2Fworkers-benchmark) (results not seen).
- Qwik, Million and Astro static hoisting were not researched beyond the Qwik loader (section 6).
- No independent SSR benchmark including Marko 6 was found; the Vue team's older critique of Marko's benchmarks is noted in search results ([gist](https://gist.github.com/yyx990803/6fcc277479a0beac2dd53adf73c11b2f), not opened).

## 5. Streaming tricks: out-of-order without JS, Early Hints, waitUntil, racing cache and origin

### Takeaway
Out-of-order HTML streaming with no JavaScript is now native in Chromium: `<template for>` with processing-instruction markers shipped in Chrome and Edge 150, with a polyfill for other browsers. Early Hints on Workers are indirect (Cloudflare replays cached `Link` headers), so a Worker cannot emit a 103 before its own handler runs on a first visit.

### Cited Findings

Declarative partial updates (page published 2026-05-19, updated 2026-09-08):

- Syntax: `<?marker name="x">` marks a spot; `<?start name="x">` ... `<?end>` wraps temporary content such as "Loading..."; a later `<template for="x">` in the same HTML stream replaces it as the parser reaches it. A marker inside a template keeps the spot open for further updates. [opened] — [Chrome: Declarative partial updates](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- Processing instructions were chosen because they "allow patching to happen without affecting the DOM", so patching works in `<head>` and inside elements like `<table>`. [opened] — [same page](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- Status: out-of-order patching is badged Chrome 150 and Edge 150; Firefox and Safari "not supported". A `template-for-polyfill` exists on npm, limited because it "cannot directly update browser's HTML parsers". Streaming setter APIs (`setHTML`, `streamHTMLUnsafe`) were testable from Chrome 148 behind a flag with launch planned for Chrome 155 (the page's badge says 157; the page is internally inconsistent). [opened] — [same page](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- Limits: `<template for>` "can only update processing instructions within the same parent element for security reasons"; a missing `<?end>` replaces to the end of the containing element; moving placeholders mid-stream can misplace content. [opened] — [same page](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- Chrome also publishes a guidance page on out-of-order HTML streaming, and InfoQ covered "native deferred HTML streaming" in September 2026. [snippet] — [Chrome guidance: OOO HTML streaming](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/out-of-order-html-streaming), [InfoQ, 2026-09](https://infoq.com/news/2026/09/native-deferred-html-streaming)

Declarative Shadow DOM slot technique (the older no-JS method):

- The server sends `<template shadowrootmode>` containing a named `<slot>` with fallback text; later light-DOM content with a matching `slot` attribute fills it. Documented by Simon Willison on 2024-03-01. [snippet] — [Simon Willison link blog](https://simonwillison.net/2024/Mar/1/streaming-html-out-of-order-without-javascript/)
- Drawbacks: it only works inside a shadow root, so each region needs a host element, and content inside a shadow root has its own slot scope, so slots cannot cross shadow boundaries. [snippet] — [dev.to write-up](https://dev.to/umesh_malik/streaming-html-out-of-order-without-javascript-2026-4ppp), [dgp1130/out-of-order-streaming listing](https://awesome.ecosyste.ms/projects/github.com%2Fdgp1130%2Fout-of-order-streaming)

Early Hints from a Worker (docs last modified 2026-04-23):

- The Worker does not send a 103. It returns `Link` headers (`rel=preload` or `rel=preconnect`) on the HTML response; "Cloudflare can cache the `Link` headers ... from HTML pages" and serve them in a 103 on later requests. Early Hints must be enabled on the zone. [opened] — [Workers example: 103 Early Hints](https://developers.cloudflare.com/workers/examples/103-early-hints)

Post-response work and racing:

- The Agents SDK itself uses `ctx.waitUntil` to run `onStateUpdate` after persisting and broadcasting, without gating the response. [snippet] — [Agents skills reference](https://developers.cloudflare.com/.well-known/skills/agents-sdk/references/state-scheduling.md)
- Workers Cache serves a stale copy at once and refreshes in the background, marked `Cf-Cache-Status: UPDATING` (2026-07-06). [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- OpenNext's static mode "buffers the entire response before sending any bytes", which is why a TTFB-based benchmark penalised it (2025-10-14). [snippet] — [Cloudflare CPU benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)

### Inferences
- Analysis: a new framework can target `<template for>` as its primary out-of-order wire format and ship the polyfill (or a few lines of inline script) only to Firefox and Safari. That removes the inline `<script>` swap that React, Solid and Marko emit per boundary, and the same markers work for later server pushes over a streamed response.
- Analysis: the same-parent restriction shapes the compiler: every deferred region's placeholder and its later template must be emitted under the same parent, which in practice means emitting late templates as direct children of `<body>` only for body-level regions, or keeping each region's parent element open. This needs a prototype.
- Analysis: because Early Hints are replayed from cache rather than emitted by the Worker, the framework's equivalent is to make the first body flush carry what a 103 would: the `<head>` with preload links and critical CSS, written from a build-time constant before any `await`. On Workers this first flush is limited by network and isolate start, not by handler work.
- Analysis: "race cache against origin" has a simple Workers form: start the dynamic fetch and the cache read together, flush the shell from whichever static source is fastest, and use `ctx.waitUntil` to refresh the cached fragment after the response ends. Workers Cache gives the whole-response version of this declaratively.

### Gaps
- Firefox and Safari standards positions on `<template for>` were not retrieved.
- Streaming JSON / React Flight alternatives and CSS-only reordering were not researched.
- I did not confirm whether a Worker can cause a 103 on a first, uncached request; the docs describe only the cached-replay path.

## 6. Zero/low-JS interactivity models

### Takeaway
The smallest proven always-loaded runtime is Qwik's roughly 1 KB event-delegation loader; hypermedia runtimes sit around 10 to 30 KB compressed. Speculation-rules prerendering has measured wins (LCP down 17.9% to 43% in published case studies), which favours an MPA whose navigations are prerendered over an SPA router.

### Cited Findings

Event-delegation micro-loader:

- Qwik's docs describe qwikloader as "about 1 kb minified" and say "it executes in less than 5ms even on mobile devices". It registers global listeners; on an event it searches the DOM for the attribute pointing to the handler (QRL), lazy-loads that handler and runs it. The cost is described as an initial cost, not a per-event cost. [snippet] — [Qwik docs: Qwikloader](https://qwik.dev/docs/advanced/qwikloader)
- Listeners and state are serialised into the HTML, so the page "is interactive as soon as Qwikloader runs"; only the chunk for the pressed control is fetched. [snippet] — [Qwik docs: Resumable vs hydration](https://qwik.dev/docs/concepts/resumable/)

Hypermedia runtimes and morphing, sizes:

- Datastar's site states 14.4 KiB. [snippet] — [data-star.dev](https://data-star.dev)
- A measurement page by Datastar's author lists htmx at 161.8 KB (30.0 KB Brotli), Idiomorph at 36.5 KB (6.5 KB Brotli), an htmx + Idiomorph + Alpine stack at 305.3 KB (57.0 KB Brotli), and Datastar at 39.1 KB (10.2 KB Brotli). The comparison uses unminified htmx against minified Datastar, so the raw-size gap is inflated; the Brotli figures are the fairer ones. Vendor-authored, undated in the snippet. [snippet] — [minification measurements](https://delaneyj.github.io/minification_measurements/htmx_idiomorph_alpine_vs_datastar)
- Datastar's author says Idiomorph is about a quarter of Datastar's size, and htmx's author is reported to plan including Idiomorph in htmx 4 (it was an extension in htmx 2). [snippet] — [Datastar essay: Another dependency](https://data-star.dev/essays/another_dependency), [Hacker News thread](https://news.ycombinator.com/item?id=46835318)

Prerendered MPAs:

- Ray-Ban (web.dev, January 2025): prerendering product pages with the Speculation Rules API gave a 43% LCP improvement on desktop and mobile; the title claims a doubled conversion rate and a 13% lower exit rate. [snippet] — [web.dev: Ray-Ban case study](https://web.dev/case-studies/rayban-speculation-rules)
- Monrif (web.dev, December 2025): up to 17.9% LCP improvement and 8.9% more engagement from speculation-rules prerender plus back/forward cache; gains were clearer on desktop, and the two techniques are not separated. [snippet] — [web.dev: Monrif case study](https://web.dev/case-studies/monrif-cwv)
- Scalemates (Akamai, August 2024): 75th-percentile LCP about 170 ms faster with prefetch and prerender rules. Akamai notes the API's primary use case is multi-page applications. [snippet] — [Akamai: Faster page loads with the Speculation Rules API](https://www.akamai.com/blog/developers/2024/aug/faster-page-loads-with-the-speculation-rules-api)

### Inferences
- Analysis (per-interaction fetch from the edge): Qwik's model costs one network round trip on first use of each handler. With Cloudflare "within ~50 ms" of most users (2026-07-06) and handler chunks served from static assets or cache, that first-use delay sits near Fly.io's 40 ms comfort line and inside its 100 ms acceptable line. So "fetch on first interaction" is viable from the edge where it was risky from a regional origin, and speculative fetch on `pointerenter`/`focus` or `modulepreload` during idle removes most of the remainder. No source measured this latency directly.
- Analysis: prerendering multiplies server load by the number of speculated pages. On Workers the marginal cost is a request charge and CPU time, or only the request charge on a Workers Cache hit, which makes aggressive speculation far cheaper than on a container origin. Speculated requests to personalised pages still execute the Worker and must be free of side effects.
- Analysis: a layered runtime follows from the size data: a roughly 1 KB delegation loader on every page, a morph step (about 6.5 KB Brotli for Idiomorph) loaded only on pages that receive server patches, and component code fetched per interaction.

### Gaps
- No measured latency for Qwik-style on-interaction chunk fetches was found.
- Alpine, Unpoly, hyperscript, morphdom, Hotwire/Turbo sizes and costs, lazy custom-element definition, and View Transitions case studies were not researched. No case study combining speculation rules with cross-document view transitions was found.
- htmx's official minified size was not retrieved; the 30.0 KB Brotli figure above is for the unminified build from a competitor's page.
- Browser support for speculation rules outside Chromium was not retrieved.

## 7. Personalisation at the edge without killing cacheability

### Takeaway
Cloudflare's own pattern is to cache what is shared and let the Worker inject per-user data into the stream; Workers Cache adds declarative variant keys (`Vary`, `ctx.props`, custom `cf.cacheKey`) but bypasses on `Authorization`.

### Cited Findings
- Workers Cache stores "a separate cached variant per distinct combination" of headers named in `Vary`; cache keys include `ctx.props`, so different props get separate entries, "which keeps multi-tenant responses isolated"; custom keys are possible with `cf.cacheKey`; an `Authorization` header triggers automatic bypass; the post says a `BYPASS` may be caused by a cookie but does not specify cookie rules (2026-07-06). [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- The SPA-shell example injects per-request bootstrap data into a static shell with HTMLRewriter while the head streams immediately. [snippet] — [Workers example: SPA shell](https://developers.cloudflare.com/workers/examples/spa-shell)
- Astro server islands keep the shell cacheable by moving personalised components to separate GET requests with their own `Cache-Control` (2024-06-13). [opened] — [Astro: Server Islands](https://astro.build/blog/future-of-astro-server-islands/)
- Next.js PPR requires the shell and postponed state to be revalidated together; serving a new shell with old state "will produce incorrect dynamic content" (2026-03-30). [opened] — [Next.js PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)

### Inferences
- Analysis: three tiers fall out, cheapest first. (a) Segment-keyed variants: map the cookie to a small segment in a gateway entrypoint and pass it as `ctx.props`, so the cache holds a handful of variants and the Worker does not run on a hit. (b) Shared shell plus per-user holes streamed by the Worker in one response. (c) Shell from Workers Cache plus client-fetched holes, when the Worker must not run at all on the document request.
- Analysis: A/B testing fits tier (a) if assignment is deterministic from a cookie; the assignment step is a tiny uncached entrypoint in front of a cached one.
- Analysis: the atomic shell-plus-state rule generalises. Any design that caches a shell separately from the code that fills its holes must version the two together (for example, a build hash in the cache key), or a deploy will pair a stale shell with new hole markup.

### Gaps
- Workers Cache cookie semantics were not documented in the launch post; the docs page was not opened ([configuration docs](https://developers.cloudflare.com/workers/cache/configuration/)).
- Signed exchanges and their interplay with prerendering and personalisation were not researched.
- No measured cache-hit rates for segment-keyed personalisation on Cloudflare were found.

## 8. Worker as per-user backend-for-frontend with a Durable Object, Cap'n Web, facets, dynamic Workers

### Takeaway
Cap'n Web (under 10 kB) lets the browser send a dependent chain of calls in one round trip, which removes client-side data waterfalls without GraphQL; Dynamic Workers and Durable Object Facets (open beta, April 2026) let a framework load per-tenant or generated UI code into an isolate with its own SQLite database.

### Cited Findings

Cap'n Web (published 2025-09-22):

- "The whole thing compresses (minify+gzip) to under 10 kB with no dependencies"; MIT licensed. [opened] — [Cap'n Web: a new RPC system for browsers and web servers](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)
- Promise pipelining: a call returns a Proxy-based promise; calling methods on it before it resolves tells the server to "insert the result of the first call into the parameters of the second", so a dependent chain costs one network round trip. [opened] — [same post](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)
- `.map()` runs the callback once on the client with a placeholder, records the pipelined calls as instructions in "a domain-specific, non-Turing-complete language", and the server replays them per element; the callback must be synchronous. [opened] — [same post](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)
- Transports: HTTP batch (one-shot; references die after the batch) and WebSocket (persistent; auth must be in-band because browsers cannot set headers on WebSockets). [opened] — [same post](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)
- Caveats: TypeScript types are not checked at runtime, so a malicious client can send wrong-typed parameters (the post suggests Zod); the library "is new and still highly experimental". It already underlies Wrangler's remote bindings. [opened] — [same post](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)
- The README notes compatibility with Workers' built-in RPC and recommends compatibility date 2026-01-20 or the `rpc_params_dup_stubs` flag. [snippet] — [cloudflare/capnweb](https://github.com/cloudflare/capnweb)
- Billing fit: each RPC session to a Durable Object counts as one request, and calls on stubs returned within the session are not billed separately (pricing page modified 2026-11-13). [opened] — [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)

Dynamic Workers and facets (published 2026-04-13):

- The Dynamic Worker Loader API loads Worker code on the fly into an isolate sandbox; the post says isolates "can load 100x faster using 1/10 the memory" than containers (no absolute numbers). [opened] — [Durable Objects in Dynamic Workers](https://blog.cloudflare.com/durable-object-facets-dynamic-workers)
- Facets: a supervisor Durable Object class loads a Durable Object class from a Dynamic Worker and runs it as a child with its own SQLite database, stored within the same object. The supervisor can add logging, limits, metrics and billing before forwarding. One object can hold many named facets. Open beta on Workers Paid. [opened] — [same post](https://blog.cloudflare.com/durable-object-facets-dynamic-workers)
- API: `this.ctx.facets.get(name, callback)` returns a stub that supports `.fetch()` and RPC; the Worker Loader binding points at no external resource. [snippet] — [Dynamic Workers docs: Durable Object Facets](https://developers.cloudflare.com/dynamic-workers/usage/durable-object-facets/)
- Cloudflare also announced Dynamic Workflows ("durable execution that follows the tenant"). [snippet, title only] — [Dynamic Workflows](https://blog.cloudflare.com/dynamic-workflows)

Realtime RSC on Durable Objects:

- RedwoodSDK is a Vite plugin providing SSR, React Server Components, server functions and realtime; the Cloudflare framework guide for it was last updated 2026-08-24. [snippet] — [Cloudflare docs: RedwoodSDK](https://developers.cloudflare.com/workers/frameworks/framework-guides/redwoodsdk)

### Inferences
- Analysis: Cap'n Web's record-and-replay is a general answer to "N+1 from the browser". Paired with a per-user Durable Object whose SQLite reads take microseconds, a page's whole client data need can resolve in one round trip to one object, with no resolver layer. A framework can generate the typed stub from the server module, so the developer writes ordinary method calls.
- Analysis: the same mechanism serves the server render. The edge Worker can open one RPC session to the user's object during SSR (one billed request), pipeline every loader call, and stream holes as each resolves.
- Analysis: facets make "page code as data" feasible: per-tenant themes, plugin UI, or model-generated components run in their own isolate with their own database under a supervising object that enforces limits. General-purpose frameworks cannot assume such a primitive. Beta status and unknown pricing make it an extension point, not a foundation.
- Analysis: since types are not enforced at runtime, a framework that exposes server objects to the browser must generate validators from the same types, or it ships an injection surface by default.

### Gaps
- Dynamic Worker pricing, cold-load time in milliseconds, and numeric limits were not in the launch post.
- No measurement of Cap'n Web latency against REST or GraphQL waterfalls was found.
- RedwoodSDK's realtime internals (whether it re-sends an RSC payload per update, its fan-out limits) could not be confirmed: the `core/realtime` page returned 404 when fetched.
- AI-generated UI executed in isolates: only Cloudflare's framing in the facets post was found; no production case study.

## 9. Existing "Cloudflare-native" UI framework attempts and remaining gaps

### Takeaway
Every Cloudflare-targeted framework found is a port or wrapper of a general model: RedwoodSDK (React RSC), vinext (Next.js API on Vite), Void (Vite full-stack kit that hosts other frameworks' rendering), HonoX (islands on Hono). None was found that compiles templates against Workers-only primitives such as pre-encoded shells, Workers Cache entrypoints, Durable Object sessions or `<template for>` streaming.

### Cited Findings
- VoidZero (Vite, Vitest, Rolldown, Oxc, Vite+) joined Cloudflare; announcement dated 2026-06-04. [snippet] — [VoidZero is joining Cloudflare](https://blog.cloudflare.com/voidzero-joins-cloudflare)
- Void (published 2026-10-15) is an open-source SDK, CLI and self-hosted platform in one npm package and Vite plugin: "Void turns a Vite app into a full-stack Cloudflare Workers app." Pages pair a `.server.ts` loader with a `.tsx` component; resource APIs use Hono; `void/db` provisions D1 on deploy; adapters exist for React and Vue; islands, prerendering and caching are mentioned without detail; RSC is not mentioned. "Void's React router is built for Async React, using transitions and Suspense". [opened] — [Deploy with Void](https://blog.cloudflare.com/deploy-with-void/)
- Void is explicitly not the rendering layer for everyone: it "integrates with existing application frameworks such as Vinext, React Router, SvelteKit, Nuxt, TanStack Start, and Astro". Void Platform runs on Workers for Platforms and needs R2 and PostgreSQL. [opened] — [Deploy with Void](https://blog.cloudflare.com/deploy-with-void/)
- vinext is Cloudflare's Vite-based reimplementation of the Next.js API surface, deployed with `vinext deploy`; Cloudflare reports 1.6x to 4.4x faster builds than Next.js 16 (vendor figure, single fixture); InfoQ described it as experimental in March 2026. [snippet] — [Cloudflare: vinext](https://blog.cloudflare.com/vinext), [InfoQ, 2026-03](https://infoq.com/news/2026/03/cloudflare-vinext-experimental)
- HonoX is a Vite-based meta-framework on Hono with file-based routing and islands, described as still alpha by a third-party comparison. [snippet, secondary] — [Flavio Copes: Void, vinext, or React Router for a Cloudflare app?](https://flaviocopes.com/cloudflare-full-stack-frameworks/)
- RedwoodSDK: Vite plugin with SSR, RSC, server functions and Durable Object realtime; a 1.0 beta announcement exists; npm showed `rwsdk@1.5.7` in search results. [snippet] — [RedwoodSDK 1.0 beta](https://rwsdk.com/blog/redwoodsdk-v1-beta), [rwsdk README on unpkg](https://app.unpkg.com/rwsdk@1.5.7/files/README.md)
- Agents SDK ships its own client hooks (`useAgent`) with state sync, which is UI plumbing for Durable Objects without a rendering model. [snippet] — [Agents: store and sync state](https://developers.cloudflare.com/agents/api-reference/store-and-sync-state/)

### Inferences
- Analysis (the gaps, from what the above did not claim): (1) no compiled, byte-level template output targeting Workers streams; (2) no framework-level use of Workers Cache entrypoints for fragment caching; (3) no HTML-first server-patch model on Durable Objects (the realtime offerings are React state or RSC); (4) no use of `<template for>` as a wire format; (5) no Cap'n Web-based data layer exposed as the default client API; (6) no precompressed-segment output. Each is a place where a Workers-only framework can differ. This list reflects what I found, not an exhaustive audit.
- Analysis: Cloudflare's own direction in 2026 (vinext, Void, the VoidZero acquisition) is compatibility and deployment ergonomics, not a new rendering model. A new framework would be complementary to Void (it could deploy through it) rather than competing with it.

### Gaps
- Not researched: Brisa, Superflare, Elysia on Workers, Leptos on workers-rs, Remix-on-Durable-Objects experiments, "Fiber"/"Flarekit"-type projects. No claims are made about them.
- HonoX's current version and streaming behaviour were not confirmed from its repository.
- GitHub and Hacker News were not searched directly for experimental Workers-native frameworks.

## 10. Where the time goes for an edge-rendered page

### Takeaway
On Workers, cold start and network distance are mostly solved (99.99% warm requests for enterprise traffic; within about 50 ms of 95% of users), so the remaining budget is dominated by data fetches and by how early the first byte is flushed; render CPU matters mainly through buffering and garbage-collection churn.

### Cited Findings
- Network: Cloudflare states its network is within about 50 ms of roughly 95% of Internet users (2026-07-06). [opened] — [Workers Cache post](https://blog.cloudflare.com/workers-cache/)
- Cold start (published 2025-09-26): "Shard and conquer" routes requests to a server that already has the Worker loaded, using a consistent hash ring. Warm request rate for enterprise traffic rose from 99.9% to 99.99%, so cold starts fell from 0.1% to 0.01% of requests. Cross-server forwarding adds "less than one millisecond" to time to first byte. [opened] — [Eliminating Cold Starts 2: shard and conquer](https://blog.cloudflare.com/eliminating-cold-starts-2-shard-and-conquer/)
- Why the older trick stopped sufficing: the 2020 approach hid the cold start inside the TLS handshake, when a Worker loaded in about 5 ms. Since then the startup CPU limit rose from 200 ms to 400 ms, paid script size rose from 1 MB to 10 MB compressed, and TLS 1.3 cut the handshake to one round trip, so cold starts often outlast the handshake. [opened] — [same post](https://blog.cloudflare.com/eliminating-cold-starts-2-shard-and-conquer/)
- Data fetch: with 5 ms per networked query, an N+1 pattern of 101 queries takes 505 ms; in a SQLite-backed Durable Object a query "can complete in microseconds" (2024-09-26, illustrative, no benchmark). [opened] — [SQLite in Durable Objects](https://blog.cloudflare.com/sqlite-in-durable-objects)
- Render CPU and buffering (2025-10-14): in profiled OpenNext, GC was 10-25% of request processing time; isolate scheduling wait, not CPU, explained much of an external benchmark's gap; buffering the whole response before the first byte hid streaming's benefit. After fixes Cloudflare reports parity with Vercel on every case except Next.js. [opened] — [Cloudflare CPU benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks)
- A Railway rerun of the same suite reports Cloudflare winning the React SSR case and Vercel the Next.js case; a repost lists React SSR timings of 177, 244, 163 and 168 ms, but the column-to-platform mapping was not visible. Vercel published its own counter-benchmarks. [snippet, ambiguous] — [Railway: server rendering benchmarks](https://blog.railway.com/p/server-rendering-benchmarks-railway-vs-cloudflare-vs-vercel), [Vercel: Fluid compute benchmark results](https://vercel.com/blog/fluid-compute-benchmark-results)
- Client side: prerendering the next page removed enough load time to cut LCP by 17.9% to 43% in published case studies (2025). [snippet] — [web.dev: Ray-Ban](https://web.dev/case-studies/rayban-speculation-rules), [web.dev: Monrif](https://web.dev/case-studies/monrif-cwv)
- Interaction budget: 40 ms round trip is "good", 100 ms acceptable for simple feedback (Fly.io, undated). [opened] — [Fly.io: Low Latency LiveView](https://fly.io/blog/low-latency-liveview/)

### Inferences
- Analysis, a ranked list of where optimisation effort should go (my ordering, drawn from the findings above, not a measured budget):
  1. **Flush before data.** The first byte should depend on nothing but the network: a build-time shell written before the first `await`. Buffering was the single largest distortion in the published benchmark dispute.
  2. **Remove data round trips.** A 5 ms hop repeated serially dwarfs render CPU. Co-locate with a Durable Object, pipeline with Cap'n Web, start all fetches before streaming.
  3. **Skip the Worker when possible.** A Workers Cache hit runs no code and bills no CPU.
  4. **Remove the next navigation's wait.** Speculation-rules prerender has the largest measured user-facing effect of anything in these notes.
  5. **Keep the bundle small.** With the startup CPU limit at 400 ms and 0.01% cold requests, cold start is a tail concern, but a small, dependency-free Worker also parses faster on every isolate start.
  6. **Cut allocation and copies in the render path.** Worth doing through design (byte chunks, coalesced byte stream), since GC reached a quarter of request time in a badly structured path.
  7. **Compression.** Precompressed segment stitching is the most speculative item: unverified feasibility, unknown saving.
- Analysis: 99.99% warm is an enterprise-traffic figure; a low-traffic site on the free plan will see more cold starts, so item 5 matters more there.

### Gaps
- No end-to-end time breakdown (DNS, TLS, TTFB, render, compress, parse) for a real Workers-rendered page was found; the ranking above is reasoning, not measurement. A first-party trace is needed.
- Cold start duration in milliseconds for modern Workers and the cold start rate for non-enterprise traffic were not given in the post.
- Compression CPU cost at the Cloudflare edge and whether it is billed to the Worker were not found.
- Client-side parse and JS execution costs for comparable pages were not researched.
