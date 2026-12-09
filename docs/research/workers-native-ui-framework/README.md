# The fastest UI on Cloudflare Workers flushes a build-time shell, skips the Worker on cache hits and ships JavaScript only per interaction

As of December 2026. Research date: 9 December 2026.

Cloudflare Workers runs each application in a V8 isolate inside the workerd runtime. Bytes that stay in workerd's C++ layer cost no JavaScript. Every chunk produced in JavaScript costs promises, lock time and garbage collection ([streams README](https://github.com/cloudflare/workerd/blob/main/src/workerd/api/streams/README.md)). The platform's own figures put typical server rendering at 10 to 20 ms of CPU, against a 10 ms limit on the Free plan ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)).

Analysis: three rules follow. The fastest page runs no Worker code, because a static asset or a Workers Cache hit served it. The next fastest writes a pre-built shell before its first `await`. The most responsive page ships no framework runtime and loads handler code per interaction.

Recommendation: build a small, compiled, HTML-first framework for app-like pages, and tune Astro 7 for content-led sites. Gate the new build on the experiments at the end of this report, because no published measurement supports either choice on Workers.

## Nothing here ran code on Workers; a fact-check re-read 182 claims against raw sources

This report synthesises six sets of research notes. The report writer opened no sources and ran no code. Two independent checkers then re-read 182 load-bearing claims against primary sources on 9 December 2026. The verdicts are in [fact-check-workers-native-ui-framework.md](fact-check-workers-native-ui-framework.md).

- **No benchmark ran on workerd or on deployed Workers.** Every performance figure for the platform comes from a published source.
- **Two first-hand measurements exist.** One researcher bundled a button counter per framework with Rolldown on 9 December 2026 and measured the sizes. Another queried the `web-features` 3.49.0 and `@mdn/browser-compat-data` 8.1.12 datasets for browser support. Both are one-setup results.
- **Read as raw text:** the Workers limits page, the changelog entries, key passages of the October 2025 benchmark post, workerd source files and READMEs, and the Cloudflare framework guides.
- **Read only through a summarising fetch tool:** every platform page behind [notes/platform-primitives.md](notes/platform-primitives.md), most pages behind [notes/frameworks-on-workers.md](notes/frameworks-on-workers.md), and several Cloudflare blog posts listed in [notes/workerd-runtime-internals.md](notes/workerd-runtime-internals.md). The researchers' quotations from those pages were the tool's extraction. The fact-check re-read the claims in its log as raw text; quotations outside the log remain unchecked.
- **Snippet-only or secondary claims** are marked "(snippet-only)" or "(secondary)" where they appear.
- **Firefox 162** is dated 8 December 2026 in the browser compatibility dataset. Nobody confirmed the release from Mozilla's own notes.

## Each term below carries one meaning in this report

- **Worker:** the deployed script and its `fetch` handler. **Isolate:** the V8 instance that runs it.
- **Static assets:** files served by Workers Static Assets without running the Worker.
- **Workers Cache:** the cache in front of a Worker launched in July 2026. The older `caches.default` object is called the **Cache API**.
- **Shell:** the part of a page known at build time. **Hole:** a region filled at request time.
- **Island:** a component that activates in the browser separately from the rest of the page.
- **Event loader:** a small inline script that catches events and imports handler code on demand.

## workerd keeps bytes in C++ for free and charges for every chunk built in JavaScript

This section draws on [notes/workerd-runtime-internals.md](notes/workerd-runtime-internals.md).

### One isolate serves many requests, so render CPU delays other requests

A single workerd process runs hundreds to thousands of isolates ([How Workers works](https://developers.cloudflare.com/workers/reference/how-workers-works/)). Each Worker instance executes on one thread at a time under a lock, so concurrent requests can block each other ([worker.h](https://github.com/cloudflare/workerd/blob/main/src/workerd/io/worker.h)). When one request computes, other requests on that isolate wait ([Cloudflare benchmarks post, October 2025](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).

Cloudflare now detects sustained CPU-heavy work and starts more isolates. Time spent waiting for an isolate is not billed as CPU time ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)). No thresholds for that heuristic are published.

Analysis: a long synchronous render is head-of-line blocking for other visitors. Lower CPU per request is the only direct control an application has.

### Cold starts are rare for busy sites and grow with top-level code

A cold start fetches the script, compiles it, runs top-level code, then handles the first request ([Shard and conquer, September 2025](https://blog.cloudflare.com/eliminating-cold-starts-2-shard-and-conquer/)). Cloudflare hides it two ways. Since 2020 it loads the Worker during the TLS handshake ([Eliminating cold starts, 2020](https://blog.cloudflare.com/eliminating-cold-starts-with-cloudflare-workers/)). Since 2025 it routes requests by consistent hash to a server that already holds the Worker.

Sharding raised the warm-request rate for enterprise traffic from 99.9% to 99.99%. Forwarding adds under 1 ms to time to first byte ([Shard and conquer](https://blog.cloudflare.com/eliminating-cold-starts-2-shard-and-conquer/)). The 99.99% figure covers enterprise traffic only. No source gives a rate for other traffic.

A Worker must parse and run its global scope within 1 second, raised from 400 ms on 10 October 2025 ([changelog](https://developers.cloudflare.com/changelog/post/2025-10-10-increased-startup-time/)). The compressed size limits were removed on 4 September 2026. The only size limit is 64 MiB uncompressed ([changelog](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/)). The OpenNext docs still state the old 3 MiB and 10 MiB limits ([OpenNext](https://opennext.js.org/cloudflare)).

Gap: no Cloudflare source gives a current cold-start duration in milliseconds or a cost per megabyte. The "5 ms" figures date from 2018 and 2020. `wrangler check startup` reports bundle size and a local startup CPU profile ([changelog, July 2026](https://developers.cloudflare.com/changelog/post/2026-07-31-wrangler-startup-profile-summary/)).

### Startup snapshots exist in the source tree, with unknown production status

The workerd tree contains a V8 startup-snapshot pipeline for JavaScript Workers. A "zygote" isolate runs the top level, and the Worker's isolate restores from the serialised result. The feature is gated and best-effort. It requires ES modules, no Wasm modules, and no pending top-level promise or `AbortSignal` state ([startup-snapshot.md](https://github.com/cloudflare/workerd/blob/main/docs/startup-snapshot.md)).

Analysis: those conditions read as a checklist for a snapshot-ready framework. No source states that Cloudflare runs the feature in production, so treat it as a possible future gain.

### The limits set a 10 ms CPU target and forbid request-time code generation

| Limit | Value (limits page dated 25 November 2026) | Framework consequence (Analysis) |
|---|---|---|
| CPU per request | 10 ms Free; 30 s default, 5 min maximum Paid | Render in low single-digit milliseconds to run on Free |
| Memory | 128 MB per isolate, heap plus Wasm | Stream; never buffer large bodies |
| Subrequests | 50 Free; 10,000 default Paid | Cache API calls share this quota |
| Connections awaiting headers | 6 per invocation; a seventh queues | Order critical fetches first |
| Startup | 1 s for global scope | Move work to build time |
| Size | 64 MiB uncompressed | Size costs startup time, not deployability |

Source for the values: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). The same page says the average Worker uses about 2.2 ms of CPU per request.

`eval()`, `new Function` and runtime Wasm compilation are not allowed during requests ([Web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/)). `eval()` and `new Function` are allowed during startup from compatibility date 2025-06-01 ([compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/)). Analysis: a template compiler must run at build time.

`Date.now()` and `performance.now()` do not advance during code execution ([Performance and timers](https://developers.cloudflare.com/workers/runtime-apis/performance/)). Analysis: a framework cannot time its own render in production. It needs the profiler or I/O boundaries.

Module-level state persists across requests. Caching an I/O object such as a `Request` there causes "Cannot perform I/O on behalf of a different request" errors ([errors page](https://developers.cloudflare.com/workers/observability/errors/)). Analysis: per-isolate caches of immutable data, such as compiled templates and encoded chunks, are legitimate.

### Internal streams avoid JavaScript per chunk; standard streams pay a locked promise loop

workerd has two stream implementations behind the same classes. Internal streams wrap native byte streams, and their data flows outside the isolate lock. Standard streams are driven by JavaScript promises inside the lock. `request.body` is internal. `new ReadableStream({...})` is always standard ([docs/streams.md](https://github.com/cloudflare/workerd/blob/main/docs/streams.md)).

| Pipe | Isolate lock | Cost |
|---|---|---|
| Internal to internal | Not held | "No JS involvement. Data never enters JS heap." |
| Internal to standard, or the reverse | Held for the whole flow | Bridges native and JavaScript promises |
| Standard to standard | Held | A promise loop per chunk |

Source: [streams README](https://github.com/cloudflare/workerd/blob/main/src/workerd/api/streams/README.md). A response body made from a standard stream runs a read-then-write promise loop under the lock.

A default value stream has a high-water mark of 1, so each chunk is a separate read. A byte stream with `highWaterMark: 4096` lets the runtime coalesce chunks ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)). `IdentityTransformStream` is a native byte stream. A standard `TransformStream` has two full queues ([streams README](https://github.com/cloudflare/workerd/blob/main/src/workerd/api/streams/README.md)).

James Snell of Cloudflare reports that each `read()` allocates promises and result objects. Each `TransformStream` adds promise machinery with no synchronous fast path ([A better streams API, February 2026](https://blog.cloudflare.com/a-better-web-streams-api/)). His published benchmark tables come from Node.js v24 and Chrome. He says the gains also hold on Workers, Deno and Bun, but gives no workerd figures.

Analysis: the cost is per chunk, not per byte. A framework should emit few, large `Uint8Array` chunks. It should avoid `TransformStream` and `TextEncoderStream` chains in the response path. For a small page with no I/O between chunks, a single body avoids the stream machinery.

Gap: no workerd-specific throughput figure compares the two implementations. No source states when bytes leave for the client, or whether the edge coalesces small writes.

### Garbage collection is the largest avoidable overhead in server rendering

In the profiled Next.js benchmark, "From 10-25% of the request processing time was being spent reclaiming memory" ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)). Snell reports rendering workloads where garbage collection takes "up to and beyond 50%" of CPU per request ([A better streams API](https://blog.cloudflare.com/a-better-web-streams-api/)).

The causes Cloudflare found were structural. One `pipeThrough()` created 50 unused 2,048-byte buffers. The OpenNext adapter copied every output chunk. A `Buffer.concat` ran only to read a length. Node streams wrapped in Web streams buffered twice. A `JSON.parse` reviver ran over 100,000 times per request ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).

Cloudflare also removed a 2017 cap on V8's young generation, for about a 25% gain on those benchmarks. `Buffer` in Workers has no memory pool, so each instance allocates independently ([Buffer docs](https://developers.cloudflare.com/workers/runtime-apis/nodejs/buffer/)).

Analysis: a framework built on web-standard byte APIs has no adapter layer, so most of these costs are avoidable by construction.

### HTMLRewriter costs per matched handler, not per byte

HTMLRewriter is the Rust `lol-html` rewriter embedded in workerd. workerd caps its memory at 3 MB and runs it on the request's thread without the lock ([html-rewriter.c++](https://github.com/cloudflare/workerd/blob/main/src/workerd/api/html-rewriter.c++)). A tag scanner skips content that no selector matches ([HTML parsing post, 2019](https://blog.cloudflare.com/html-parsing-2/)). Replacement content can be a string, a `Response` or a `ReadableStream` ([HTMLRewriter docs](https://developers.cloudflare.com/workers/runtime-apis/html-rewriter/)).

Analysis: HTMLRewriter is a native stream splicer for HTML the framework did not compile. A compiled template already knows where its holes are and does not need it. Broad selectors turn it into a per-node JavaScript loop. An async handler stalls the stream at that point.

Gap: no throughput figure or per-handler overhead is published for HTMLRewriter inside workerd.

### Module loading is eager before compatibility date 2026-11-17

The legacy module registry "compiles your entire Worker bundle up front, whether or not a given module ever gets imported". A rewritten registry compiles modules on first import ([module registry post, September 2026](https://blog.cloudflare.com/workers-module-registry-nodejs/)). It is the default from compatibility date 2026-11-17. Earlier dates opt in with the `new_module_registry` flag ([compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/)). The Cloudflare Vite plugin uploads Rolldown's code-split module graph unchanged.

Analysis: per-route chunks reduce startup compilation only under the new registry. A framework should emit them and pin a compatibility date of 2026-11-17 or later.

### Node compatibility costs nothing to enable, and Wasm rendering is unproven

From compatibility date 2026-08-04, `nodejs_compat` is on by default ([Node.js compatibility](https://developers.cloudflare.com/workers/runtime-apis/nodejs/)). Cloudflare states the native modules carry "no performance penalty" when enabled ([Node.js in Workers, 2025](https://blog.cloudflare.com/nodejs-workers-2025/)). Analysis: the risk is using Node streams and `Buffer` as an adaptation layer in the render path.

Wasm must ship as a pre-compiled module, counts against the 128 MB limit and tends to enlarge the bundle ([WebAssembly docs](https://developers.cloudflare.com/workers/runtime-apis/webassembly/)). It also disqualifies a Worker from the startup-snapshot pipeline. Gap: no measurement shows a Wasm template renderer beating JavaScript string building on Workers.

### A framework should exploit six behaviours and avoid six

Analysis, summarising the section:

| Exploit | Avoid |
|---|---|
| Static assets and Workers Cache hits that run no isolate | Standard `TransformStream` chains in the response path |
| Internal-to-internal pipes for pass-through bodies | Many small chunks; value streams with the default high-water mark |
| Per-isolate caches of immutable chunks and route tables | Module-level request state or I/O objects |
| Build-time compilation; startup-only `eval` | Request-time code generation |
| Native helpers: `TextEncoder`, HTMLRewriter, edge compression | `node:stream`, `Buffer`, and compressing in the Worker |
| A pinned recent compatibility date for spec-correct streams | Heavy top-level work, and Wasm in the main Worker |

## The primitives around the Worker decide page latency more than the renderer does

This section draws on [notes/platform-primitives.md](notes/platform-primitives.md). The researchers read its sources through a summarising fetch tool; the fact-check re-read the claims in its log as raw text.

### A matching static asset is served without running the Worker

"Requests to static assets are free and unlimited", and a matching file is served without invoking Worker code ([billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/index.md)). Assets are cached across the network, with tiered fills ([Static Assets overview](https://developers.cloudflare.com/workers/static-assets/index.md)).

The default asset header is `Cache-Control: public, max-age=0, must-revalidate`. `_headers` rules do not apply to Worker-generated responses ([headers](https://developers.cloudflare.com/workers/static-assets/headers/index.md)). Analysis: the build must emit a `_headers` file that marks content-hashed files immutable.

Three gotchas matter. `run_worker_first` bills the Worker for matching requests and returns 429 on an exhausted Free plan. A `Range` request returns the full file with status 200. HTML and assets can hit different Worker versions after a deploy ([billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/index.md)).

### Workers Cache removes the Worker from the request path for shared pages

Workers Cache was announced on 6 July 2026 as "available today to every Worker on any plan". The post uses neither "beta" nor "GA". On a fresh hit, "your Worker doesn't run at all" ([Workers Cache post](https://blog.cloudflare.com/workers-cache/)). It is enabled with `cache.enabled` in the Wrangler config ([configuration](https://developers.cloudflare.com/workers/cache/configuration/index.md)).

It honours `Cache-Control`, including `stale-while-revalidate`, plus `Vary` and `Cache-Tag`. The Worker purges by tag with `ctx.cache.purge({ tags })`. `ctx.props` is part of the cache key. An `Authorization` header bypasses the cache. A hit bills the request with no CPU time ([Workers Cache post](https://blog.cloudflare.com/workers-cache/)).

The limits shape a framework. Only `GET` and `HEAD` are cached. Durable Object invocations are never cached. There is no pre-warm API. Zone cache rules do not apply ([limitations](https://developers.cloudflare.com/workers/cache/limitations/index.md)). The Worker version is in the key by default, so each deploy starts cold. `cross_version_cache` shares entries across versions ([configuration](https://developers.cloudflare.com/workers/cache/configuration/index.md)).

The older Cache API stays per data centre. It has no tiering and no `stale-while-revalidate` ([Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/index.md)). The notes also say it has no request collapsing; that page does not mention collapsing (not verified against the source). The Worker must run to call it.

Of three points the notes left open, a check against the primary pages on 9 December 2026 settled two:

- **Static asset billing.** Asset requests are "free and unlimited" until Workers Cache is enabled. With caching on, asset requests and Worker-to-Worker calls bill at the standard request rate ([pricing](https://developers.cloudflare.com/workers/platform/pricing/index.md), footnotes 3 and 4). The launch post says the same.
- **Cache key and cookies.** The key includes the path and query string, and parameter order matters ([cache keys](https://developers.cloudflare.com/workers/cache/cache-keys/index.md)). That page says the standard automatic bypass rules for `Set-Cookie` and `Authorization` apply. Their exact conditions were not read.
- **`ctx.cache.invalidate()`.** Still open: the docs name it; the launch post lists it as planned.

### Data location decides latency more than render CPU does

Analysis, a rough per-call budget assembled from the cited figures below; it is not a Cloudflare table:

| Store | Cost on the render path | Source |
|---|---|---|
| Durable Object SQLite, inside the object | "microseconds" per query, plus the hop to the object | [SQLite in Durable Objects, 2024](https://blog.cloudflare.com/sqlite-in-durable-objects/) |
| KV, hot key | Under 1 ms for the hottest keys, over 40% of KV requests (announced September 2024, rollout then pending) | [Faster Workers KV](https://blog.cloudflare.com/faster-workers-kv) |
| KV, cold read | p95 about 50 ms, p99 about 250 ms after August 2025, measured inside KV's storage gateway Worker | [KV changelog](https://developers.cloudflare.com/changelog/post/2025-08-22-kv-performance-improvements/) |
| D1 or a Hyperdrive database | 1 to 3 ms per query when placed nearby; 20 to 30 ms from a distant region | [How Hyperdrive works](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/index.md) |

The Hyperdrive figures are extended to D1 by analogy. KV changes "may take up to 60 seconds or more" to appear elsewhere ([How KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/index.md)). Analysis: KV suits configuration and rendered fragments, not read-your-own-writes state.

D1 read replication requires the Sessions API. Bookmarks give sequential consistency, including read-your-own-writes ([D1 read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/index.md)). Analysis: a framework can carry the bookmark in a cookie.

A Durable Object is created near its first caller and does not move afterwards ([data location](https://developers.cloudflare.com/durable-objects/reference/data-location/index.md)). Analysis: it suits per-user and per-document state, and it is poor as one global database.

Gap: Cloudflare publishes no end-to-end percentile for a D1 query, a Worker-to-object hop or an R2 read from a Worker.

### Placement trades one long hop for many, and the docs conflict on RPC

Placement supports automatic `mode = "smart"` and explicit hints such as `region = "aws:us-east-1"` ([Placement](https://developers.cloudflare.com/workers/configuration/placement/index.md)). Cloudflare recommends an edge Worker for routing and a placed back-end Worker joined by a service binding. Smart Placement is still described as beta.

The docs conflict. The placement page says "Placement only affects the execution of fetch event handlers. It does not affect RPC methods or named entrypoints." The RPC page says Smart Placement "is currently ignored when making RPC calls" ([Workers RPC](https://developers.cloudflare.com/workers/runtime-apis/rpc/index.md)). Yet the placement page's own example calls the placed Worker over RPC.

Recommendation: call a placed Worker through its `fetch` handler until a test settles the conflict. With Workers Cache and Smart Placement together, a full miss can cross between locations twice; a fix is planned ([Workers Cache post](https://blog.cloudflare.com/workers-cache/)).

### Service bindings add no latency within 32 invocations, and bill per call once Workers Cache is on

"When you use Service Bindings, there is zero overhead or added latency", and both Workers run on the same thread by default ([service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/index.md)). Binding calls incur no extra request fee ([pricing](https://developers.cloudflare.com/workers/platform/pricing/index.md)). A request allows at most 32 Worker invocations.

Workers Cache changes both rules. Once it is enabled, binding calls bill as requests. Only `fetch()` calls on an entrypoint are cached: custom RPC methods "bypass the cache and always run the callee" ([Workers Cache limitations](https://developers.cloudflare.com/workers/cache/limitations/index.md)).

RPC adds promise pipelining: dependent calls are sent without waiting for the first to complete ([Workers RPC](https://developers.cloudflare.com/workers/runtime-apis/rpc/index.md)). Cap'n Web brings the same model to the browser in under 10 kB. Its authors call it "still new and experimental" ([Cap'n Web post, September 2025](https://blog.cloudflare.com/capnweb-javascript-rpc-library/)).

### Early Hints are replayed from cache, and Speed Brain skips Worker routes

Cloudflare builds 103 Early Hints by caching `Link` preload and preconnect headers from earlier responses. The cache key is the URL without its query string ([Early Hints](https://developers.cloudflare.com/cache/advanced-configuration/early-hints/index.md)). The Worker does not send the 103 itself ([Workers example](https://developers.cloudflare.com/workers/examples/103-early-hints)). A cached 103 can reach an unauthenticated visitor before a 403.

The Pages migration matrix marks Early Hints on Workers as "Unsupported, workaround available". Its footnote says Workers can use them when the zone setting is on and the Worker sends `Link` headers ([migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/index.md)). Gap: no measurement confirms this for Worker-generated responses, so it still needs a test.

"Speed Brain will not prefetch on routes that run Workers" ([Speed Brain](https://developers.cloudflare.com/speed/optimization/content/speed-brain/index.md)). Analysis: a Workers framework must ship its own speculation rules.

### The edge compresses, and compression dictionaries are passthrough only

Cloudflare compresses responses to visitors with Gzip, Brotli or Zstandard. The default depends on the zone plan: Zstandard on Free, Brotli on Pro and Business, Gzip on Enterprise ([content compression](https://developers.cloudflare.com/speed/optimization/content/compression/)). A Worker that serves pre-compressed bytes must set `encodeBody: "manual"` ([Response](https://developers.cloudflare.com/workers/runtime-apis/response/)).

Zone features that rewrite HTML, such as Rocket Loader and Email Address Obfuscation, force a decompress and recompress ([content compression](https://developers.cloudflare.com/speed/optimization/content/compression/)).

Shared compression dictionaries reached open beta on 30 April 2026 in passthrough mode. Cloudflare forwards `dcb` and `dcz` responses and does not compute them ([changelog](https://developers.cloudflare.com/changelog/post/2026-04-30-shared-dictionaries-passthrough-beta/)). Cloudflare's lab test cut a 272 KB bundle from 92.2 KB with gzip to 2.6 KB against the previous version ([shared dictionaries post](https://blog.cloudflare.com/shared-dictionaries)). That figure is vendor-reported.

Gap: no source measures whether edge compression buffers streamed HTML before flushing. Marko's docs warn that automatic gzip and Brotli compression can delay small chunks when buffer sizes are set high ([Marko streaming docs](https://markojs.com/docs/explanation/streaming)). This gap could defeat the whole streaming design, so it is the first experiment.

### Pricing bills CPU and requests, never waiting

The Paid plan bills $0.30 per million requests past 10 million and $0.02 per million CPU milliseconds past 30 million. There is "No charge or limit for duration" and no egress charge ([pricing](https://developers.cloudflare.com/workers/platform/pricing/index.md)).

Analysis: the cheapest page is also the fastest. Waiting on data and streaming cost nothing. Prerendered pages cost nothing unless Workers Cache is enabled, which bills each asset request. Cache hits cost a request and no CPU.

### A hibernating Durable Object holds idle WebSockets at no duration charge

With the WebSocket Hibernation API, an idle object is evicted from memory and "Billable Duration (GB-s) charges do not accrue during hibernation" ([Durable Object WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/index.md)). Incoming messages bill at 20 to 1. Outgoing messages are free ([pricing](https://developers.cloudflare.com/workers/platform/pricing/index.md)).

Cloudflare's worked example prices 100 objects with 100 hibernating connections each at $20.65 a month. The non-hibernating example with 100 always-active objects costs $419.30 ([Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).

On wake, the constructor runs again and in-memory state is gone. Per-connection attachments are limited to 16,384 bytes. Gap: wake latency and the connection limit per object are not in the pages read.

## Every activation strategy pays in re-executed code, serialised state or a round trip

This section draws on [notes/framework-rendering-architectures.md](notes/framework-rendering-architectures.md). Sizes marked "measured" are the researcher's 9 December 2026 counter builds, compressed with Brotli. They are indicative only.

### Frameworks split three ways on how a page becomes interactive

Hydration re-runs application code to restore state the server already computed. It sends data once as HTML and once as JavaScript ([Carniato, 2022](https://dev.to/this-is-learning/why-efficient-hydration-in-javascript-frameworks-is-so-challenging-1ca3)). Resumability serialises handlers, state and framework state into the HTML instead ([Hevery, 2022](https://www.builder.io/blog/hydration-is-pure-overhead)). Server-driven HTML activates nothing and pays a round trip per interaction.

| Framework (version) | Rendering and streaming | Activation | Counter size (measured) | What it costs |
|---|---|---|---|---|
| React 19.3, Next.js 16 | Suspense fallback first, later hidden HTML plus an inline swap script; Server Components; Partial Prerendering | Selective hydration per boundary; the whole tree re-executes eventually | 58.2 kB | Largest runtime; Flight serialisation; boundary management |
| Astro 7 | HTML with all client JavaScript stripped; server islands fetched by a separate `GET` | Islands hydrate separately | Depends on the island's library | One extra request per server island; state lost on navigation |
| Qwik 2 (release candidate) | Resumable; out-of-order streaming experimental | Event loader, handlers on demand | 2.1 kB loader plus 2.5 kB preloader; 50.4 kB core on demand | Serialised state enlarges HTML; core cost is deferred, not removed |
| Marko 6 | String concatenation in one pass; streaming since 2013 | Resumes; reactivity resolved at build time | 1.8 kB (lower bound, no page bootstrap) | The most demanding compiler to build (Analysis) |
| Solid 2.0 | Async in the reactive graph; streaming fragment coordination | Hydration by boundary-local snapshot | 9.9 kB render, 15.5 kB hydrate (compiler-version caveat) | Runtime reportedly grew for async (secondary) |
| Svelte 5 | Compiled; async server rendering is not streamed yet | Hydration | 10.4 kB | No out-of-order streaming |
| Vue 3.5 and 3.6 release candidate | Virtual DOM; Vapor mode only in release candidates | Hydration; Nuxt lazy hydration | 20.5 kB | Any prop change hydrates a lazy component at once |
| Preact 11, Fresh | Islands rendered on server and client | Island hydration | 5.0 kB | Island props must be serialisable; no functions |
| Hono JSX (Hono 5) | Async components; experimental Suspense streaming | Optional client runtime | 6.2 kB | Docs claim 2.8 kB; the measurement differs |
| htmx 4, Turbo 8, Datastar | Server returns HTML fragments or patches | None; a fixed library | 12.0 kB, 22.6 kB, 4.0 to 11.6 kB | Every interaction is a round trip |
| Phoenix LiveView | Stateful server process; diffs over a socket | None | Not measured | Server memory per connected user |

Sources: [React 18 working group](https://github.com/reactwg/react-18/discussions/37), [React Server Components](https://react.dev/reference/rsc/server-components), [Astro islands](https://docs.astro.build/en/concepts/islands/), [Astro server islands](https://docs.astro.build/en/guides/server-islands/), [Qwik 2 RC](https://next.qwik.dev/blog/qwik-2-rc/), [Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast), [Solid changelog](https://raw.githubusercontent.com/solidjs/solid/refs/heads/main/packages/solid/CHANGELOG.md), [Svelte await expressions](https://svelte.dev/docs/svelte/await-expressions), [Nuxt components](https://nuxt.com/docs/4.x/directory-structure/app/components), [Fresh islands](https://usefresh.dev/docs/concepts/islands), [Hono JSX DOM](https://hono.dev/docs/guides/jsx-dom), [htmx 4](https://four.htmx.org/announcements/2026-08-28-htmx-4.0.0-is-released), [Turbo page refreshes](https://turbo.hotwired.dev/handbook/page_refreshes), [Datastar](https://data-star.dev/), [Phoenix LiveView](https://phoenix-live-view.hexdocs.pm/Phoenix.LiveView.html).

Three vendor figures differ from the measurements. Hono's docs say 2.8 kB; the measurement is 6.2 kB. Qwik's docs say the loader is "about 1 kb"; the measurements are 1.4 kB for version 1 and 2.1 kB for version 2. Datastar's site says 12.52 KiB in one reading and 14.4 KiB in another (snippet-only).

Analysis: the floor for an interactive page with a framework is about 2 kB. Only a compiler that emits per-template code against tree-shaken helpers reaches it. Runtime-interpreted libraries cannot go below roughly 10 kB, because the whole interpreter ships.

### Marko 6 serialises only state the client can reach

Marko 6 resolves reactivity at build time: "No dependency tracking happens at runtime" ([Why is Marko Fast?](https://markojs.com/docs/explanation/why-is-marko-fast)). Its bundle size is "determined purely by the amount of interactivity, not by component architecture" ([fine-grained bundling](https://markojs.com/docs/explanation/fine-grained-bundling)). A template with no interactivity stays out of the client bundle ([Marko, August 2026](https://markojs.com/docs/newsletter/august-2026)).

Qwik 2's resumability shows its serialisation cost. One starter page grew from 19,191 to 22,991 bytes of HTML against version 1 ([Classmethod analysis, October 2026](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)). Carniato notes that resumability "is not concerned with when code loads, or how much of it does load" ([Resumability, WTF?](https://dev.to/this-is-learning/resumability-wtf-2gcm)).

Analysis: expression-level compile-time analysis gets most of resumability's benefit with less serialised state. Islands with serialisable props are the cheapest model to implement. Compiler-proved resumability is the most expensive.

### Compiled string building wins micro-benchmarks, and pipeline overhead costs more

One renderer-only benchmark shows Marko at 6,675 operations per second against React at 764. The same benchmark shows bare React at 766 and the Next.js app router at 53 ([eknkc/ssr-benchmark](https://github.com/eknkc/ssr-benchmark)). The page is undated and predates current versions.

TanStack Start raised its throughput 5.5 times in 2026 by removing client-oriented work from the server path, measured on Node.js ([TanStack blog, March 2026](https://tanstack.com/blog/tanstack-start-5x-ssr-throughput)). React's Flight deserialisation gained about 75% when a `JSON.parse` reviver was replaced ([Platformatic benchmark](https://blog.platformatic.dev/react-ssr-framework-benchmark-tanstack-start-react-router-nextjs)).

Analysis: a new framework gets most of its server win from a thin pipeline. Compiling templates to string concatenation gives a further multiple. Hydration markers and duplicated data are a server cost too, because they double body size.

Gap: no benchmark compares the December 2026 versions of these frameworks on one machine.

### Every framework streams out of order with an inline script, and Chromium now has a native form

React sends a hidden element followed by an inline script that swaps it into the placeholder ([React 18 working group](https://github.com/reactwg/react-18/discussions/37)). Qwik 2 uses the same pattern; one measured swap script was 1,769 bytes ([Classmethod analysis](https://dev.classmethod.jp/en/articles/qwik-2-rc-changes/)).

Chrome and Edge 150 shipped a declarative form. A processing instruction such as `<?marker name="x">` marks a spot. A later `<template for="x">` replaces it with no script ([Chrome: declarative partial updates](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)). Firefox and Safari do not support it. A `template-for-polyfill` package exists. The template "can only update processing instructions within the same parent element".

Chromium also added streaming HTML setters such as `streamHTMLUnsafe()`. The Chrome page is internally inconsistent: its text says Chrome 155 and its badge says 157. The compatibility dataset says 157 ([BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)).

### Server functions are universal, and single-flight mutations are the frontier

SvelteKit's remote functions come in four kinds: `query`, `form`, `command` and `prerender`. A mutation can refresh queries on the server and return the new data in the same response ([SvelteKit remote functions](https://svelte.dev/docs/kit/remote-functions)). They are still experimental. Solid 2.0 lets any computation return a promise, with server functions in core ([Solid 2.0 release notes](https://newreleases.io/project/github/solidjs/solid/release/solid-js@2.0.0)).

Opinion (the researcher's): SvelteKit's four-way split with schema validation is the cleanest model on offer in 2026.

### Server-driven UI wins when the interaction needs the server anyway

Field data supports server round trips. Sites using htmx pass the INP threshold 98.6% of the time, against 67.5% for Next.js sites ([corewebvitals.io, December 2026](https://www.corewebvitals.io/state-of-cwv/explorer/technologies/frameworks/by-inp/all)). The htmx sample is 355 self-selected sites with desktop included, so it is suggestive only.

Fly.io's guidance for LiveView is that under 40 ms is good and under 100 ms is acceptable for a like button ([Fly.io](https://fly.io/blog/low-latency-liveview/)). LiveView hands client-only concerns to client-side hooks ([Phoenix LiveView](https://phoenix-live-view.hexdocs.pm/Phoenix.LiveView.html)).

Gap: no published measurement compares interaction latency for server-driven UI against a client-rendered application at controlled round-trip times.

## Existing frameworks run well on Workers, and nobody has published what they cost there

This section draws on [notes/frameworks-on-workers.md](notes/frameworks-on-workers.md).

### Cloudflare invests in Astro, vinext and the Vite plugin, not in a new rendering model

The Cloudflare Vite plugin runs server code inside workerd during development and preview ([Vite plugin post, April 2025](https://blog.cloudflare.com/introducing-the-cloudflare-vite-plugin)). The Astro team joined Cloudflare on 16 January 2026; Astro stays MIT-licensed ([Astro joins Cloudflare](https://blog.cloudflare.com/astro-joins-cloudflare/)). VoidZero, the company behind Vite and Rolldown, joined on 4 June 2026 ([VoidZero post](https://blog.cloudflare.com/voidzero-joins-cloudflare)).

Analysis: every Cloudflare-targeted framework found is a port or wrapper of a general model. None compiles templates against Workers-only primitives. That list reflects what the research found, not an exhaustive audit ([notes/unconventional-edge-ui-designs.md](notes/unconventional-edge-ui-designs.md)).

### No independent 2026 benchmark of server rendering on Workers exists

The only cross-framework numbers on Workers come from one October 2025 benchmark and its vendor reruns. They disagree with each other.

| Run | Next.js | React | SvelteKit |
|---|---|---|---|
| Vercel, 9 October 2025, before Cloudflare's fixes (seconds, Vercel vs Workers) | 0.534 vs 1.895 | 0.138 vs 0.476 | 0.113 vs 0.292 |
| Railway, 20 October 2025, after the fixes (ms, Workers vs Vercel) | 1,274 vs 1,089 | 163 vs 168 | 314 vs 367 |

Sources: [Vercel](https://vercel.com/blog/fluid-compute-benchmark-results), [Railway](https://blog.railway.com/p/server-rendering-benchmarks-railway-vs-cloudflare-vs-vercel). Both authors are interested parties. Cloudflare says the original gap "was not really measuring CPU time" and reports parity after its fixes "in every benchmark case except the one based on Next.js" ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).

Gap: no published figure gives CPU milliseconds per render, requests per second or time to first byte for Astro, React Router, vinext or SvelteKit on Workers.

### Astro is the best-supported framework on Workers

Since Astro 6, the adapter "runs `workerd` at every stage: development, prerendering, and production" ([Astro 6](https://astro.build/blog/astro-6)). Astro 7 made a rendering engine claimed to be "~2.4× faster" the default and made route caching stable ([Astro 7](https://astro.build/blog/astro-7/)). The claim has no Workers-specific run.

Route caching maps onto Workers Cache through the experimental `cacheCloudflare()` provider ([Astro caching](https://docs.astro.build/en/guides/caching/)). A fully prerendered Astro site needs no Worker at all ([Cloudflare Astro guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)). Sessions use KV, with propagation of up to 60 seconds ([adapter docs](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)).

A server island ships a fallback and a script that fetches the island's HTML. Props travel encrypted in a `GET` query string. Past 2,048 bytes Astro switches to `POST`, which is not cached ([server islands](https://docs.astro.build/en/guides/server-islands/)). Analysis: a server island improves cacheability, not the latency of the personalised part.

Gap: whether on-demand Astro responses stream by default on Workers was not confirmed.

### React on Workers pays for what surrounds the renderer

React's docs direct edge runtimes to `renderToReadableStream` ([React docs](https://react.dev/reference/react-dom/server/renderToPipeableStream)). The costs Cloudflare measured were development-mode React when `NODE_ENV` is unset, adapter layers, value streams and `JSON.parse` revivers ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).

One React issue reports throughput falling from 329 to 29 requests per second with Server Components rendering on Node.js. It closed as stale with no maintainer response ([facebook/react#34727](https://github.com/facebook/react/issues/34727)). Treat the size of that cost as unproven.

**vinext.** Cloudflare reimplemented the Next.js API surface on Vite. Its maturity signals conflict:

- The page description of the 1.0 post of 28 September 2026 says it "graduates from an AI experiment to a production-ready framework" ([Vinext 1.0](https://blog.cloudflare.com/vinext-nextjs-on-vite/)).
- Cloudflare's Next.js guide, modified 5 November 2026, says "vinext is in beta" and also recommends it as the default ([Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)).
- The README says "Under active development" and "not yet a drop-in replacement for every application or production workload" ([vinext README](https://github.com/cloudflare/vinext)).

The launch claims of 4.4 times faster builds and 57% smaller client bundles have shrunk. The project's own page on 8 December 2026 shows a 3.41 s build against 4.40 s and a 158.2 KB bundle against 185.6 KB ([vinext benchmarks](https://vinext.dev/benchmarks)). It publishes no runtime numbers. Cache Components and Partial Prerendering are incomplete.

**OpenNext.** Cloudflare now positions it for applications that cannot yet migrate to vinext ([Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)). Its revalidation setup can involve R2, a Durable Object queue, a tag cache on D1 or Durable Objects, and a purge object ([OpenNext caching](https://opennext.js.org/cloudflare/caching)).

**React Router v8.** Released 17 June 2026. It uses the Cloudflare Vite plugin, supports prerendering, and calls its Server Components support "still in progress and unstable" ([React Router v8](https://remix.run/blog/react-router-v8)).

**RedwoodSDK.** Version 1.0 shipped 11 March 2026 as a Cloudflare-only Vite plugin with Server Components and realtime. It publishes no performance numbers ([RedwoodSDK 1.0](https://rwsdk.com/blog/redwood-v1-getting-out-of-the-weeds)).

Server bundle sizes span nearly three orders of magnitude (about 700 times): a Hono sample at 11.47 KiB ([Hono docs](https://hono.dev/docs/)), a 33-route vinext app at 270.1 KB gzip ([vinext benchmarks](https://vinext.dev/benchmarks)), and an OpenNext starter at 8 MiB ([changelog, June 2025](https://developers.cloudflare.com/changelog/post/2025-06-05-open-next-size/)).

### The same five moves tune every framework

None of these checklists has been validated by measurement. The framework-specific items are the researcher's assembly of documented options.

**All frameworks**

1. Serve static output from static assets so the Worker does not run. Add immutable headers for hashed files in `_headers`.
2. Enable Workers Cache. Send `Cache-Control` with `max-age` and `stale-while-revalidate`, plus `Cache-Tag`. Avoid `Vary: *` ([Workers Cache post](https://blog.cloudflare.com/workers-cache/)).
3. Stream bytes with no extra transform layers. Use byte streams with `highWaterMark: 4096`. Keep `JSON.parse` revivers out of hot paths ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).
4. Keep global scope and the bundle small. Measure with `wrangler check startup`.
5. Profile CPU with DevTools locally, or capture production profiles in the dashboard ([CPU profiling](https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/index.md)).

**Astro**

1. Prerender by default; render on demand only where needed.
2. Use Astro 7 for the queued rendering engine.
3. Enable `cacheCloudflare()` and set `maxAge`, `swr` and `tags` through `routeRules`.
4. Move personalised parts to `server:defer` islands. Keep props under 2,048 bytes so the request stays a cacheable `GET`. Set `ASTRO_KEY` for rolling deploys.
5. Set `session: false` when sessions are unused.
6. Choose `imageService` deliberately, for example `{ build: 'compile', runtime: 'cloudflare-binding' }`.
7. Find slow pages with `astro build --timings`, and fetch data in parallel inside components ([Astro 7.4](https://astro.build/blog/astro-740/)).

**React-based frameworks**

1. Set `NODE_ENV=production`; an unset value runs React in development mode.
2. vinext: run `npx vinext check` first. Deploy with `--warm-cache`. Choose `workersCacheCdnAdapter()`. Do not depend on Cache Components ([vinext README](https://github.com/cloudflare/vinext)).
3. OpenNext: keep the adapter current. Use R2 with `withRegionalCache` in `long-lived` mode, not KV ([OpenNext performance tips](https://opennext.js.org/cloudflare/perf)). Mark pages that must stream `force-dynamic`; Cloudflare found OpenNext inhibits streaming for cacheable pages ([Cloudflare benchmarks post](https://blog.cloudflare.com/unpacking-cloudflare-workers-cpu-performance-benchmarks/)).
4. React Router v8: use `@cloudflare/vite-plugin`, prerender static routes, and treat Server Components as unstable.
5. Avoid native modules such as `sharp`; they cannot load in Workers.

**SvelteKit and Hono**

1. SvelteKit: use `adapter-cloudflare`. Set headers for dynamic responses in the `handle` hook ([adapter docs](https://svelte.dev/docs/kit/adapter-cloudflare)).
2. Hono: use the `hono/tiny` preset when size matters. Serve the client from static assets.

## The browser now does declaratively what frameworks ship JavaScript for

This section draws on [notes/browser-speed-techniques.md](notes/browser-speed-techniques.md).

### Mobile field data is the design target

In July 2025, 48% of mobile sites passed all Core Web Vitals. The median mobile page shipped 646 KB of JavaScript. Median mobile lab blocking time was 1,916 ms, against 92 ms on desktop ([Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance); [Page Weight](https://almanac.httparchive.org/en/2025/page-weight)).

Alex Russell's 2026 baseline is a 9 Mbps network with 100 ms round-trip time and a Samsung Galaxy A24. Low-end Android phones run about nine times slower per core than current iPhones ([Performance Inequality Gap, 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)).

Lab blocking time correlates weakly with field INP: pass rates range from 95% to 93% across buckets ([corewebvitals.io](https://www.corewebvitals.io/state-of-cwv/explorer/metrics.synthetic.tbt_ms/by-inp/all)). Analysis: what runs during an interaction appears to matter more than load-time blocking.

### Flush the head first, and give Safari visible content early

Browsers parse HTML as it arrives. A preload scanner fetches resources ahead of a blocked parser, and it reads only markup ([web.dev: preload scanner](https://web.dev/articles/preload-scanner)). Analysis: the framework should flush `<head>` before any data work and keep every resource discoverable in markup.

WebKit gates first paint on a heuristic of contentful pixels. The bug remains open ([WebKit bug 252413](https://bugs.webkit.org/show_bug.cgi?id=252413)). Community reports put Safari's threshold near 512 visible characters (not verified). Analysis: a streamed shell needs real visible content, not only a spinner.

The 14 kB first-flight figure is a rule of thumb. QUIC specifies a similar initial window of ten datagrams ([RFC 9002](https://www.rfc-editor.org/rfc/rfc9002.html)). The median mobile HTML response is 33 KB; the chapter does not say whether that is compressed ([Page Weight](https://almanac.httparchive.org/en/2025/page-weight)).

### Speculation rules, view transitions and the back/forward cache replace a client router

| Technique | Support | Evidence |
|---|---|---|
| Speculation rules (prefetch, prerender) | Chrome 109. Safari 27.3 beta, prefetch only. Firefox Nightly only | Ray-Ban: 43% better LCP ([web.dev](https://web.dev/case-studies/rayban-speculation-rules)) |
| `prerender_until_script` | Chrome 144 origin trial; experimental | Pauses at the first blocking script ([Chrome blog](https://developer.chrome.com/blog/prerender-until-script-origin-trial)) |
| Cross-document view transitions | Chrome 126, Safari 18.2, Firefox 162 (release dated 8 December 2026 in BCD) | Both documents must opt in |
| Back/forward cache | All engines | 1 in 5 mobile navigations is back or forward ([web.dev](https://web.dev/articles/bfcache)) |

Support data: [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data) and [web-features](https://www.npmjs.com/package/web-features). The two datasets disagree on Firefox view transitions; `web-features` 3.49.0 still lists Firefox as unsupported.

In Chrome, `eager` rules prefetch after a 10 ms hover on desktop. `conservative` rules fire on pointer down ([Chrome: prerender pages](https://developer.chrome.com/docs/web-platform/prerender-pages)). Servers detect speculative requests with the `Sec-Purpose` header. Speculated `GET` requests must be free of side effects.

Early Hints need care. Shopify found pages without Early Hints had better mobile FCP, and LCP degraded with four or more preloads ([Shopify, June 2025](https://performance.shopify.com/blogs/blog/early-hints-at-shopify)). Safari ignores preload hints in a 103 response. Recommendation: send preconnect plus at most one to three preloads.

Analysis: a framework can guarantee back/forward cache eligibility by construction. It should never use `unload`, avoid `no-store` on documents, and close connections on `pagehide`.

### Baseline platform features cover most component JavaScript

| Safe in all three engines (Baseline) | Needs a fallback |
|---|---|
| `<dialog>`, Popover API, `command` and `commandfor` | Anchor positioning (Firefox incomplete) |
| `<details name>` accordions, `@starting-style`, `:has()` | Customizable `<select>` (Firefox behind flags) |
| Container queries, `content-visibility` | Scroll-driven animations (Baseline only since October 2026) |
| Declarative Shadow DOM, Navigation API | `moveBefore()` and `scheduler.yield()` (no Safari) |
| Same-document view transitions, `setHTMLUnsafe()` | `<template for>` and streaming setters (Chromium only) |

Source: [web-features 3.49.0](https://www.npmjs.com/package/web-features), queried 9 December 2026.

### Small external modules behind an inline event loader keep pages interactive

V8 advice is to split bundles larger than about 50 to 100 kB and to avoid inline scripts over 1 kB. Scripts under 1 KiB are not code-cached ([V8: cost of JavaScript, 2019](https://v8.dev/blog/cost-of-javascript-2019); [V8: code caching](https://v8.dev/blog/code-caching-for-devs)). `modulepreload` is Baseline and lets the browser fetch a module graph without discovering it level by level.

Qwik's loader registers global listeners, walks the event path for handler attributes, imports the named module and calls it ([Qwikloader docs](https://qwik.dev/docs/advanced/qwikloader)). Angular's event replay captures interactions before hydration and re-dispatches them afterwards ([Angular hydration](https://angular.dev/guide/hydration)).

Analysis: a handler module costs one round trip on first use unless it was preloaded. The event loader should preload on `pointerenter` and `focusin`, and at idle. Gap: no source measures that first-use latency.

### An edge round trip fits the INP budget only after local feedback

A user-initiated response feels instant within 100 ms ([web.dev: RAIL](https://web.dev/articles/rail)). Good INP is 200 ms or less, measured to the next paint ([web.dev: INP](https://web.dev/articles/inp)). Cloudflare cites a trimean TCP connection time of 50 ms as an example from closely contested networks, not as a global figure ([Cloudflare network performance](https://blog.cloudflare.com/network-performance-birthday-week-2026/)). Round-trip time at the 75th percentile is about 100 ms ([Performance Inequality Gap](https://infrequently.org/2025/11/performance-inequality-gap-2026/)).

Analysis: one server-driven interaction on the 75th-percentile network lands near 150 to 250 ms. That suits open, submit, filter and navigate. It is too slow for typing, dragging, toggles and menus. Painting local feedback at once satisfies INP, because INP ends at the next paint.

### A service worker in the navigation path can be slower than the edge

Service worker start-up is "usually around 50ms" and about 250 ms on mobile ([web.dev: navigation preload](https://web.dev/blog/navigation-preload)). Recommendation: ship no service worker by default. If one is needed, enable navigation preload and static routes.

### Images and fonts decide LCP on most pages

The LCP element is an image on 76% of mobile pages. Only 17.3% of those images set `fetchpriority="high"`, and 62% of mobile pages have an unsized image ([Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)). Recommendation: an image component should require dimensions and mark one priority image.

## Thirteen ideas only a Workers-only framework can adopt

This section draws on [notes/unconventional-edge-ui-designs.md](notes/unconventional-edge-ui-designs.md). Every feasibility rating is the researchers' or this report's analysis, not a measured result.

### 1. Write a pre-encoded shell from module constants before the first `await`

- **Evidence:** Next.js documents a "CDN shell + origin compute" mode where "the static shell TTFB drops to edge latency" ([PPR platform guide](https://nextjs.org/docs/app/guides/ppr-platform-guide)). An Astro demo loaded a static shell in 21 ms on Vercel ([Astro server islands, 2024](https://astro.build/blog/future-of-astro-server-islands/)).
- **Drawbacks:** shell and hole code must be versioned together, or a deploy pairs a stale shell with new markup. No measurement of `TextEncoder` cost on Workers exists.
- **Feasibility:** high. A constant in the bundle needs no I/O before the first byte. No published time-to-first-byte figure exists for this pattern on Workers.

### 2. Cache fragments as Workers Cache entrypoints keyed by `ctx.props`

- **Evidence:** cache keys include the entrypoint and `ctx.props`. Caching applies to service-binding and `ctx.exports` calls ([configuration](https://developers.cloudflare.com/workers/cache/configuration/index.md)).
- **Drawbacks:** Worker-to-Worker calls bill as requests once caching is on. Each fragment counts toward 32 invocations per request.
- **Feasibility:** medium. The docs state that caching applies to `fetch()` calls over service bindings and `ctx.exports`; nobody has measured it. Test it first.

### 3. Serve personalised pages as a few segment-keyed variants

- **Evidence:** callers with different `ctx.props` "get separate cache entries", so one user's response cannot reach another's cache ([Workers Cache post](https://blog.cloudflare.com/workers-cache/)).
- **Drawbacks:** a small uncached entrypoint still runs to map the cookie to a segment. Cookie bypass rules are undocumented.
- **Feasibility:** medium. It suits A/B tests and logged-in versus logged-out variants.

### 4. Use `<template for>` as the out-of-order wire format

- **Evidence:** shipped in Chrome and Edge 150; a polyfill exists ([Chrome docs](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)).
- **Drawbacks:** no Firefox or Safari support. The same-parent restriction constrains where the compiler emits late templates. Carniato notes frameworks struggle to adopt standards before all browsers support them ([Carniato, 2026](https://dev.to/this-is-learning/javascript-frameworks-heading-into-2026-2hel)).
- **Feasibility:** medium. Emit the standard markers and ship a small inline patcher to other browsers. This needs a prototype.

### 5. Split an edge shell Worker from a placed data Worker

- **Evidence:** Cloudflare recommends the split ([Placement](https://developers.cloudflare.com/workers/configuration/placement/index.md)). A distant query costs 20 to 30 ms; a nearby one costs 1 to 3 ms ([Hyperdrive](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/index.md)).
- **Drawbacks:** the docs conflict on whether placement applies to RPC. It helps only with two or more sequential queries.
- **Feasibility:** high through the `fetch` handler. A framework can generate both Workers from one codebase.

### 6. Make a Durable Object both the render data source and the live session

- **Evidence:** SQLite queries inside the object complete "in microseconds" ([SQLite in Durable Objects](https://blog.cloudflare.com/sqlite-in-durable-objects/)). Hibernating connections bill no duration.
- **Drawbacks:** the object never moves, so distant users pay a hop per message. Hibernation discards memory, which fights designs that diff against the previous render. One search found no LiveView-style framework on Durable Objects.
- **Feasibility:** medium. Send idempotent fragment patches, not diffs. Scope objects to a user or document.

### 7. Resolve a page's data in one round trip with Cap'n Web pipelining

- **Evidence:** a dependent chain of calls costs one network round trip. An RPC session to a Durable Object bills as one request ([Cap'n Web post](https://blog.cloudflare.com/capnweb-javascript-rpc-library/); [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).
- **Drawbacks:** the library is "still highly experimental". Types are not checked at runtime, so the framework must generate validators.
- **Feasibility:** medium. Keep it behind the framework's own server-function interface.

### 8. Stitch precompressed segments instead of compressing per request

- **Evidence:** Zstandard frames are independent, and concatenated frames decode to concatenated content ([RFC 8878](https://www.rfc-editor.org/rfc/rfc8878.html)). `encodeBody: "manual"` returns bytes as-is.
- **Drawbacks:** independent chunks compress worse. Browser handling of multi-frame bodies was not verified. Whether the edge transcodes a hand-encoded body was not verified. One search found no prior art.
- **Feasibility:** low; the most speculative idea here. Edge compression CPU may not be billed to the Worker at all.

### 9. Ship dictionary-compressed deltas of each deploy

- **Evidence:** a 272 KB bundle fell to 2.6 KB against its previous version ([shared dictionaries post](https://blog.cloudflare.com/shared-dictionaries)). Support exists in Chrome 130 and Firefox 161.
- **Drawbacks:** no Safari support. The build must compute the deltas, because Cloudflare only passes them through. No measurement exists for HTML.
- **Feasibility:** high for hashed bundles; unknown for HTML shells.

### 10. Warm the cache at 0% traffic before promoting a deploy

- **Evidence:** vinext 1.0 deploys a new version at 0% traffic, requests pages from it, then promotes it ([Vinext 1.0](https://blog.cloudflare.com/vinext-nextjs-on-vite/)). Workers Cache has no pre-warm API.
- **Drawbacks:** traffic-aware selection needs zone analytics and a custom domain.
- **Feasibility:** high; proven by vinext.

### 11. Speculate aggressively, because a cache hit bills no CPU

- **Evidence:** prerender case studies report LCP gains of 17.9% to 43% ([Monrif](https://web.dev/case-studies/monrif-cwv); [Ray-Ban](https://web.dev/case-studies/rayban-speculation-rules)). A cache hit costs one request charge.
- **Drawbacks:** Chromium only for now. Personalised speculated pages still run the Worker.
- **Feasibility:** high as a progressive enhancement.

### 12. Keep the top level snapshot-ready

- **Evidence:** the conditions are listed in [startup-snapshot.md](https://github.com/cloudflare/workerd/blob/main/docs/startup-snapshot.md).
- **Drawbacks:** production status is unknown.
- **Feasibility:** free to respect; the benefit is unproven.

### 13. Load per-tenant interface code into facets

- **Evidence:** a supervisor Durable Object can run a dynamically loaded class with its own SQLite database ([Durable Object Facets](https://developers.cloudflare.com/dynamic-workers/usage/durable-object-facets/index.md)).
- **Drawbacks:** Workers Paid plan only ([Dynamic Workers pricing](https://developers.cloudflare.com/dynamic-workers/pricing/)), with no published cold-load time. Its beta status was not verified against the source.
- **Feasibility:** low as a foundation; treat it as an extension point.

## Recommended design: compile to byte chunks, cache in three tiers, activate per interaction

Everything in this section is a recommendation built on the analysis above. None of it has been measured.

### Rendering pipeline: one byte path with no adapters

1. **Compile templates at build time** into three outputs. The first is static HTML runs, pre-encoded as `Uint8Array` module constants. The second is a server function that writes dynamic values into a framework-owned buffer. The third is a client module holding only the reactive expressions.
2. **Return a single body for pages with no awaited data.** Skip the stream machinery.
3. **Use one byte stream for pages with holes.** Create it with `type: 'bytes'` and a high-water mark of several kilobytes. Enqueue few, large chunks.
4. **Import nothing from `node:stream` and never use `Buffer`** in the render path. Use no `TransformStream` and no `TextEncoderStream`.
5. **Keep one production code path.** Mode flags caused two of the benchmark errors Cloudflare documented.
6. **Pass request context explicitly in compiled code.** Offer `AsyncLocalStorage` as an option until its cost on workerd is measured.

### Streaming: start every fetch, flush the shell, then fill holes as they resolve

1. Start all data fetches before writing the first byte. Order them so the critical ones take the first six connections.
2. Flush the `<head>` and shell before the first `await`. Include stylesheet links, the priority image and enough visible content for Safari to paint.
3. Stream each hole as it resolves, as a `<?marker>` placeholder and a later `<template for>`. Send a small inline patcher to browsers without support.
4. Reserve space for every hole to prevent layout shift.
5. Do not compress in the Worker. Tell users to switch off zone features that rewrite HTML.

### Caching: static assets first, Workers Cache second, shell plus holes third

| Tier | Use for | Mechanism |
|---|---|---|
| 1. Static assets | Pages known at build time; all hashed files | Prerender inside workerd; immutable `_headers` |
| 2. Workers Cache | Shared dynamic pages and segment variants | `max-age` plus `stale-while-revalidate`; `Cache-Tag`; purge on mutation |
| 3. Shell plus holes in one response | Per-user pages | The Worker runs, flushes the constant shell and streams the holes |

Make cache directives and tags part of the route definition, as Astro 7 does. Keep the Worker version in the cache key by default, and warm the cache at 0% traffic on deploy. Put a build hash in any fragment cache key. Treat KV and R2 response caches as legacy. Budget for request charges: with Workers Cache on, static asset requests and binding calls bill at the standard request rate. Expose cacheable fragments through `fetch` handlers, because RPC methods bypass the cache.

### Interactivity: four layers, each used only when the one below cannot do the job

1. **Platform features, no JavaScript.** Dialogs, popovers, `command` and `commandfor`, accordions, view transitions and speculation rules are defaults.
2. **An inline event loader of about 1 to 2 kB.** It delegates events, imports handler modules on demand and preloads them on `pointerenter`, `focusin` and idle. The compiler serialises only state that client code can reach.
3. **Server-driven patches.** Forms and navigation-like actions call the Worker. The response uses the same `<template for>` format as streaming. The page paints local feedback first.
4. **Live state, opt-in.** A Durable Object per user or document pushes idempotent HTML patches over a hibernating WebSocket.

The rule for authors: typing, dragging, toggles and menus stay local. Open, submit, filter and navigate go to the server.

### Data and state: server functions with declared refreshes, stored near the reader

1. Offer server functions in four kinds: query, form, command and prerender. Validate at the boundary. Let mutations declare which queries they refresh, returned in the same response.
2. Make forms work without JavaScript.
3. Use D1 Sessions and carry the bookmark in a cookie.
4. Use a Durable Object for per-user or per-document state. Use KV for configuration only.
5. Generate a placed data Worker when a route runs two or more sequential queries. Call it through `fetch`.
6. Emit a `Server-Timing` header from binding-call durations, which do advance because they are I/O.
7. Default trace sampling to a low rate; stored traces became billable on 1 December 2026 ([Workers traces](https://developers.cloudflare.com/workers/observability/traces/index.md)).

### Build-time work: everything the request does not need to do

1. Prerender in workerd, and emit `_headers`.
2. Emit stable per-route `Link` headers that do not depend on query parameters, for Early Hints replay.
3. Emit a speculation-rules block and the view-transition opt-in on every page.
4. Emit per-route chunks, so the new module registry compiles only the modules a request imports.
5. Pin a compatibility date of 2026-11-17 or later, for the new module registry and spec-correct stream behaviour.
6. Keep the top level free of pending promises, signals and Wasm.
7. Publish hashed bundles with `Use-As-Dictionary`, and precompute `dcz` deltas against the previous deploy.
8. Fail the build when a route exceeds its budget.

### Budgets to hold the design to

Opinion: these targets come from the evidence, and the first experiment must confirm they are reachable.

| Budget | Target | Basis |
|---|---|---|
| Server CPU per rendered page | Low single-digit milliseconds | Platform average 2.2 ms; Free limit 10 ms |
| Server bundle | Tens of kilobytes | Hono 11 KiB; vinext 270 KB gzip |
| Client JavaScript, static page | Zero | Marko ships none for static routes |
| Client JavaScript, counter page | Under 5 kB Brotli | Preact 5.0 kB; Marko 1.8 kB lower bound |
| Shell flush | Before any data fetch resolves | Buffering was the largest distortion in the 2025 benchmark dispute |

## Optimisation effort pays most where the Worker waits, not where it computes

Analysis: this ranking is reasoning from the findings, not a measured budget.

1. **Flush before data.** The first byte should depend on nothing but the network.
2. **Remove data round trips.** A serial 5 ms hop repeated 101 times takes 505 ms ([SQLite in Durable Objects](https://blog.cloudflare.com/sqlite-in-durable-objects/)). That dwarfs render CPU.
3. **Skip the Worker.** A static asset or cache hit runs no code.
4. **Remove the next navigation's wait.** Prerendering has the largest measured user-facing effect in the notes.
5. **Ship less client JavaScript.** The gap between mobile and desktop INP pass rates is 77% against 97%.
6. **Keep the bundle and top level small.** Cold starts are a tail concern for busy sites and a larger one for low-traffic sites.
7. **Cut allocation and copies in the render path.** Do it through design; garbage collection reached a quarter of request time in a badly structured path.
8. **Compression tricks.** Dictionary deltas for bundles are proven. Segment stitching is speculative.

## Verdict: tune Astro for content sites now, and build new only for what Astro cannot express

Opinion, with the reasoning shown.

**The case for Astro.** Cloudflare owns it. It runs workerd at every stage. It maps route caching onto Workers Cache. Its renderer got faster in 2026. A team that tunes Astro is aligned with Cloudflare's investment.

**What Astro does not offer, on the evidence read.** Its deferred regions arrive by a separate request and a client script, not in the same response. Its islands hydrate with a client library; it has no expression-level client compiler. Nothing read shows it emitting pre-encoded byte chunks or using Durable Object sessions. Nobody has published its CPU cost per render on Workers.

**The case against React-based options.** React Router's Server Components are unstable. vinext's maturity signals conflict. The documented React costs on Workers sit partly in React itself (value streams, `JSON.parse` revivers) and partly in adapters and configuration.

**Verdict.** Use tuned Astro 7 for content-led sites today. Build the new framework for app-like pages where same-response holes, a 2 kB activation floor and server-driven patches matter. Proceed past a prototype only if the first experiment shows a clear gap in CPU per render or time to first byte.

A new framework would complement Cloudflare's direction, which is compatibility and deployment ergonomics, not a new rendering model.

## Fourteen questions stay open

1. Does edge compression buffer streamed HTML before flushing, and does the answer differ between Gzip, Brotli and Zstandard?
2. Does placement apply to RPC calls? Two primary pages conflict.
3. What does Workers Cache add to the bill for an asset-heavy page? The pricing page says static asset requests bill at the standard rate once it is enabled.
4. Is vinext production-ready or beta? Cloudflare's own pages conflict.
5. The docs say service-binding and `ctx.exports` `fetch()` calls pass through Workers Cache; does a test confirm it? What are the query-string and cookie rules?
6. Are Early Hints generated from `Link` headers on Worker-generated responses?
7. What does a cold start cost per megabyte today, and how often do non-enterprise sites see one?
8. Are startup snapshots and code caching for user bundles live in production?
9. What do `AsyncLocalStorage`, `TextEncoder.encodeInto()` and `FixedLengthStream` cost on workerd?
10. Does an inline event loader count as a blocking script for `prerender_until_script`?
11. Will Firefox and Safari adopt `<template for>`? No standards position was retrieved.
12. What are Durable Object wake latency and the WebSocket limit per object?
13. Do browsers accept multi-frame Zstandard bodies, and does the edge pass hand-encoded bodies through?
14. How do local-first sync engines compare? Only Zero 1.0 was read, through one secondary article that reports a 232 KB gzipped client and no server rendering ([InfoQ](https://infoq.com/news/2026/06/zero-version-1)). Linear, ElectricSQL, Replicache, InstantDB, Convex and PowerSync were not researched.

Also not researched: Leptos and Dioxus, PartyKit, HonoX internals, Fresh and Marko Run on Workers, Workers for Platforms, and Containers.

## Run nine experiments first, because no published measurement exists

A local version of experiment 1 ran on 9 December 2026 for Astro, Marko and Qwik. Its method, results and limits are in [experiments/render-benchmark](../../../experiments/render-benchmark/README.md). The deployed run is still open.

Each experiment answers a question that decides part of the design. Run them on deployed Workers, and read CPU time from Workers analytics, because in-Worker clocks do not advance.

| # | Experiment | Measure | Decides |
|---|---|---|---|
| 1 | Render one realistic page in Astro 7, React Router v8, vinext, SvelteKit, Hono JSX and a hand-compiled prototype | CPU ms per request, time to first byte, bundle size, `startup_time_ms` | Build new or tune Astro |
| 2 | Vary the response body: one string, one `Uint8Array`, a byte stream with few chunks, a value stream with many, an `IdentityTransformStream`; pre-encoded against encoded per request | CPU ms and garbage-collection share | The rendering pipeline |
| 3 | Stream a shell, wait one second, stream a hole, under each edge compression default | When each chunk reaches the browser | Whether streaming works at all behind edge compression |
| 4 | Flush a constant shell before a slow data fetch | Time to first byte and FCP against a buffered render | Idea 1 |
| 5 | Probe Workers Cache: binding calls, `ctx.props` variants, query strings, cookies, asset billing, Early Hints replay | `Cf-Cache-Status`, invoices, 103 responses | Ideas 2 and 3; the request bill |
| 6 | Call a placed Worker by `fetch` and by RPC | The `cf-placement` header and latency | The placement conflict |
| 7 | Prototype `<template for>` output with the fallback patcher, and an inline event loader under `prerender_until_script` | Correctness per browser; patcher size; prerender completion | Idea 4 and the activation model |
| 8 | Deploy bundles from 10 kB to 10 MB, under the legacy and the new module registry | Cold time to first byte on a low-traffic route | Bundle and route-chunk policy |
| 9 | Fetch a handler module on first interaction from static assets, on a throttled mobile profile | Time from event to handler run | Whether per-interaction loading is fast enough |

Lower priority, after those nine: Durable Object wake latency for live sessions, Zstandard frame stitching, dictionary-compressed HTML, and a Wasm renderer against JavaScript string building.

## Conclusion

The research changes the framing of the question. On Workers, the renderer is rarely the constraint. The platform already hides cold starts and distance for most traffic. What remains is when the first byte leaves, how many data hops precede the rest, and how much JavaScript the phone must run.

That shifts a framework's value from its component model to its defaults. The winning defaults are a shell that needs no I/O, a cache that removes the Worker, and activation that loads per interaction. Every one of those claims rests on reasoning from vendor documents. The nine experiments are therefore the first deliverable, and the framework is the second.
