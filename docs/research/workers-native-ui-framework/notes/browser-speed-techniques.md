# Browser-side and protocol-level speed techniques (status at 9 December 2026)

How to read these notes:

- Every finding carries the URL it came from. "Not verified" marks a claim I could not confirm from a primary source in this session.
- Browser support comes from two machine-readable datasets that I downloaded and queried directly on 9 December 2026:
  - **web-features 3.49.0** (the Baseline dataset behind webstatus.dev), https://www.npmjs.com/package/web-features. Cited below as [WF].
  - **@mdn/browser-compat-data 8.1.12**, data timestamp 3 December 2026, https://www.npmjs.com/package/@mdn/browser-compat-data. Cited below as [BCD].
- The two datasets sometimes disagree. [WF] gives the first version that supports *every* sub-feature, so it is stricter; [BCD] gives per-property versions. Where they differ I give both.
- Current stable versions per [BCD] (3 December 2026): Chrome 158 (released 17 November 2026), Firefox 161 (24 November 2026), Safari 27.2 (26 October 2026). Firefox 162 was listed as beta with a planned release of 8 December 2026, and Safari 27.3 as beta with no date. I did not confirm that Firefox 162 shipped on schedule, so anything "Firefox 162" below is "scheduled for 8 December 2026, release not confirmed".
- Edge follows Chrome's version numbers within a few days for every feature below ([WF]), so the tables list Chrome only.

## 1. Metrics: Core Web Vitals, TTFB, JS payloads, INP pass rates, frameworks, and the JS-to-INP relationship

### Takeaway
The thresholds are unchanged (LCP 2.5 s, INP 200 ms, CLS 0.1 at the 75th percentile), and in July 2025 only 48% of mobile sites passed all three while the median mobile page shipped 646 KB of JavaScript and 1.9 s of lab blocking time. The link between JS and INP is real but shows up weakly in lab-to-field correlations; it shows up strongly in per-framework field data, where Next.js sites pass INP far less often than htmx, Alpine or jQuery sites.

### Cited Findings

Definitions and thresholds

- Good LCP is 2.5 s or less, good INP is 200 ms or less, good CLS is 0.1 or less; a page passes when it meets all three at the 75th percentile of page loads, split by mobile and desktop (page last updated 31 October 2024) — [web.dev: Web Vitals](https://web.dev/articles/vitals)
- INP is "the longest interaction observed, ignoring outliers"; it counts clicks, taps and key presses, not scrolling or hovering. Good is ≤200 ms, poor is >500 ms. Each interaction has three phases: input delay, processing duration, presentation delay. One of the worst interactions is ignored per 50 interactions (page updated 2 September 2025) — [web.dev: INP](https://web.dev/articles/inp)
- Poor LCP is above 4.0 s; poor FCP is above 3.0 s; good FCP is under 1.8 s — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- TTFB: good is 0.8 s or less, poor is above 1.8 s. It is not a Core Web Vital. A 103 Early Hints response counts as the "first bytes", and an early flush of the `<head>` also registers as `responseStart`, so TTFB is hard to compare across platforms. Chrome moved `responseStart` to the final response in version 115 and reverted that in version 133 (page updated 18 November 2025) — [web.dev: TTFB](https://web.dev/articles/ttfb)
- Total Blocking Time (TBT) is a lab proxy for INP and "not a substitute" — [web.dev: INP](https://web.dev/articles/inp)

Field data, July 2025 (HTTP Archive crawl plus CrUX)

- Sites passing all Core Web Vitals: 48% mobile (44% in 2024, 36% in 2023), 56% desktop. Secondary pages pass more often than home pages (56% vs 45% on mobile) — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- Good LCP: 62% mobile, 74% desktop. Good CLS: 81% mobile, 72% desktop. Good TTFB: 44% mobile, 55% desktop. Good FCP: 55% mobile — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- Good INP: 77% mobile (74% in 2024), 97% desktop. On mobile by popularity: top 1,000 sites 63%, top 10,000 and top 100,000 both 56%, top 10 million 76%. Mobile secondary pages pass INP less often than home pages (69% vs 80%) — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- Lab TBT, mobile: median 1,916 ms (up 58% from 1,209 ms in 2024), p75 4,193 ms, p90 7,555 ms. Desktop median 92 ms — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- Only 15% of mobile pages pass Lighthouse's render-blocking-resources audit — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)

Page weight, July 2025

- Median JavaScript per page: 646 KB mobile, 708 KB desktop; p90 1,910 KB mobile. Median unused JavaScript: 251 KB mobile. Median 22 JS requests on mobile — [Web Almanac 2025, Page Weight](https://almanac.httparchive.org/en/2025/page-weight)
- Median HTML per page: 33 KB mobile (p90 151 KB). Median CSS: 79 KB mobile. Median total page: 2,164 KB mobile, 2,412 KB desktop; median 72 requests on mobile — [Web Almanac 2025, Page Weight](https://almanac.httparchive.org/en/2025/page-weight)
- Alex Russell's 2026 baseline: P75 network is 9 Mbps down, 3 Mbps up, 100 ms RTT; test phone is a Samsung Galaxy A24 4G. To be interactive in 3 s on that baseline a JS-heavy page can afford about 1.2 MiB total on the critical path, of which 0.62 MiB is JS; a JS-light page can afford 2.0 MiB with 0.3 MiB of JS. Mobile JS is 680 KiB at P50 and 1.3 MiB at P75 — [Infrequently Noted: The Performance Inequality Gap, 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Low-end Android single-core performance is about 9x slower than contemporary iPhones; mid-tier Android is more than 3.5x slower — [Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Sites have about one soft navigation per hard navigation (RUM Archive, and 0.8 to 1.1 in Chrome data for the top 10K origins), so Russell concludes up-front JS justified by later in-page navigation is "de minimis" (his opinion, on his data) — [Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/)

Performance by framework

- INP by framework, December 2026 edition, 255,128 crawled sites, "Chrome field data", **all devices combined** (third-party tracker, not the official HTTP Archive Core Web Vitals Technology Report):

  | Framework | p75 INP | Sites passing INP | Sites |
  |---|---|---|---|
  | htmx | 108 ms | 98.6% | 355 |
  | jQuery | 104 ms | 96.7% | 172,546 |
  | Alpine.js | 115 ms | 96.4% | 3,263 |
  | React | 103 ms | 95.3% | 11,782 |
  | Vue | 127 ms | 95.2% | 15,007 |
  | Svelte | 139 ms | 91.8% | 559 |
  | Nuxt | 156 ms | 88.9% | 1,632 |
  | Remix | 145 ms | 88.0% | 57 |
  | Angular | 162 ms | 87.7% | 4,106 |
  | Gatsby | 180 ms | 81.0% | 272 |
  | Next.js | 231 ms | 67.5% | 2,200 |

  — [corewebvitals.io: Frameworks by INP](https://www.corewebvitals.io/state-of-cwv/explorer/technologies/frameworks/by-inp/all)
- When INP replaced FID it "predictably dropped the CWV pass rates" of sites built on React, Angular and Ember — [Infrequently Noted](https://infrequently.org/2025/11/performance-inequality-gap-2026/)

Measured relationship between JS or main-thread time and INP

- Lab TBT against field INP, December 2026, 237,124 sites with field data, all devices: sites with 0 ms TBT pass INP 95% of the time (median INP 81 ms); 1 to 200 ms TBT 95% (87 ms); 201 to 600 ms 94% (92 ms); over 600 ms 93% (96 ms). The gap across buckets is two percentage points — [corewebvitals.io: TBT by INP](https://www.corewebvitals.io/state-of-cwv/explorer/metrics.synthetic.tbt_ms/by-inp/all)
- GOV.UK removed jQuery (about 30 KiB) in March 2022 and measured 11% less blocking time at the 75th percentile and 10% less at the 95th — [web.dev: GOV.UK drops jQuery](https://web.dev/articles/gov-uk-drops-jquery)
- Client-rendered markup "can also increase INP" because it runs as one large task instead of streaming in chunks — [web.dev: preload scanner](https://web.dev/articles/preload-scanner)

### Inferences
- The mobile numbers are the ones a framework must design for: 77% good INP on mobile against 97% on desktop, and a 20x gap in median lab TBT (1,916 ms vs 92 ms).
- The weak TBT-to-INP correlation is partly an artefact: the corewebvitals.io data mixes desktop and mobile, and load-time TBT does not measure what handlers do at interaction time. The framework table, from the same dataset, separates much more sharply (98.6% to 67.5%), which suggests that *what runs during an interaction* (hydration, re-rendering large trees) matters more than load-time blocking.
- Secondary pages pass INP less often than home pages on mobile but pass the overall CWV more often, which fits a pattern where later pages load faster but do more work per interaction.

### Gaps
- The Web Almanac 2025 JavaScript chapter returned HTTP 404 at https://almanac.httparchive.org/en/2025/javascript on 9 December 2026; I could not confirm it was published. JS figures above come from the Page Weight chapter.
- I did not reach the official HTTP Archive Core Web Vitals Technology Report (httparchive.org/reports/techreport). The framework table is from a third-party tracker and has no mobile-only split, no Astro and no Qwik.
- I found no study that regresses field INP on JS bytes directly. The Almanac Page Weight chapter lists INP-by-weight breakdowns that I did not retrieve (the page was truncated).

## 2. HTML streaming in browsers: parser, preload scanner, early flush, buffering thresholds, the 14 kB rule

### Takeaway
Browsers parse and paint HTML as it arrives, and a secondary preload scanner fetches resources ahead of the blocked parser, so a framework should flush `<head>` (CSS links, preloads) before doing any data work and keep everything discoverable in markup. The 14 kB figure is a rule of thumb, not a cliff, and QUIC specifies almost the same initial window (ten datagrams, capped at 14,720 bytes).

### Cited Findings
- The primary parser pauses at stylesheets and at scripts without `async` or `defer`; CSS blocks rendering as well as script execution. `type=module` scripts are deferred by default. The preload scanner reads raw markup ahead of the blocked parser and starts fetches; it reads only HTML — [web.dev: preload scanner](https://web.dev/articles/preload-scanner)
- Patterns that hide resources from the scanner, with measured costs on simulated 3G: scripts injected from JS wait for the blocking stylesheet; `data-src` lazy loading of an above-the-fold image cost about 100 ms of LCP; a CSS `background-image` LCP cost about 250 ms until preloaded; inlining CSS plus four base64 fonts moved FCP from about 2.7 s to 5.8 s and LCP from about 3.5 s to just over 7 s — [web.dev: preload scanner](https://web.dev/articles/preload-scanner)
- WebKit gates first paint on a heuristic of "contentful pixels" (`FrameView::checkAndDispatchDidReachVisuallyNonEmptyState`), not a byte count. The reporter (Malte Ubl) saw Safari delay painting for more than 5 s on a streamed page with little text. Bug status: NEW, unresolved, last modified 29 March 2025; no fix or Safari version recorded — [WebKit bug 252413](https://bugs.webkit.org/show_bug.cgi?id=252413)
- In the same bug, the reporter states that Chrome paints after 65 KB or before a synchronous script tag in the body. This is a bug comment, **not verified** against Chromium source — [WebKit bug 252413](https://bugs.webkit.org/show_bug.cgi?id=252413)
- Community reports put Safari's streaming threshold at about 512 characters of *visible* content (head elements, scripts and hidden elements do not count), and about 250 renderable bytes in WKWebView. **Not verified**; these are observations in mailing-list and forum posts — [webkit-unassigned, September 2024](https://lists.webkit.org/pipermail/webkit-unassigned/2024-September/1186581.html), [Apple Developer Forums thread 736218](https://developer.apple.com/forums/thread/736218)
- Setting `X-Content-Type-Options` can remove browser buffering at the start of a response (MIME sniffing) — [Marko docs: HTML Streaming](https://markojs.com/docs/explanation/streaming)
- The 14 kB rule: TCP slow start allows 10 packets of up to 1,460 bytes (about 14,600 bytes) before an acknowledgment. It is inexact because response headers and TLS and HTTP/2 setup use packets, handshake ACKs grow the window before HTML is sent, and some CDNs use larger windows. In one Wireshark capture of Amazon's home page the author estimated 28 KB to 57 KB could be in flight when HTML started. Advice: put critical resources first, keep pages small, "don't get too hung up on this 14 KB number" (last edited 28 June 2022) — [Tune The Web: Critical Resources and the First 14 KB](https://www.tunetheweb.com/blog/critical-resources-and-the-first-14kb/)
- QUIC: "Endpoints SHOULD use an initial congestion window of ten times the maximum datagram size", limited "to the larger of 14,720 bytes or twice the maximum datagram size". Before the client's address is validated the server "can be further limited by the anti-amplification limit" — [RFC 9002 section 7.2](https://www.rfc-editor.org/rfc/rfc9002.html)
- Out-of-order streaming needs a little client JS to move fragments into place, and placeholders can cause layout shift unless space is reserved — [Marko docs: HTML Streaming](https://markojs.com/docs/explanation/streaming)
- Things that silently break streaming: reverse-proxy buffering, HTTP/1.0 upstreams, CDN settings (Fastly needs `beresp.do_stream = true`; Akamai's `buffer-response`), and compressor buffers — [Marko docs: HTML Streaming](https://markojs.com/docs/explanation/streaming)
- Airbnb reported that early flush gave a flat FCP reduction of about 100 ms on every page tested. **Not verified**: the article returned HTTP 403; the figure is from a search-result summary — [Airbnb Engineering: Improving Performance with HTTP Streaming](https://medium.com/airbnb-engineering/improving-performance-with-http-streaming-ba9e72c66408)
- HTTP/3 is Baseline since 16 September 2024 (Chrome 87, Firefox 88, Safari 18) — [WF](https://www.npmjs.com/package/web-features)

### Inferences
- With the median mobile HTML document at 33 KB uncompressed (section 1), a typical compressed document fits in or near the first flight on both TCP and QUIC. The budget that matters is "head plus above-the-fold markup in the first flight", not the whole page.
- For Safari, a streamed shell should contain real visible content (text, sized boxes) early; a shell that is only a spinner or empty containers may not paint.
- QUIC's anti-amplification limit (three times the bytes received from an unvalidated client, in RFC 9000) can make the very first flight on a new HTTP/3 connection smaller than on TCP. I did not fetch RFC 9000 to cite the 3x figure.

### Gaps
- No primary Chromium or Gecko documentation of first-paint and chunk-flush thresholds found.
- No measurement found of first-flight size in practice on HTTP/3 at major CDNs.
- I did not confirm how browsers batch parsing of very small chunks (the parser yields on time and token budgets; no source retrieved).

## 3. Navigation speed-ups without a client router

### Takeaway
Chromium gives a multi-page site near-instant navigations with declarative features alone: speculation rules, cross-document view transitions, the back/forward cache and `blocking=render`. Safari has had cross-document view transitions since 18.2, Firefox is scheduled to gain them in 162, and both are only now adding speculation-rules prefetch, so prefetch and prerender are still a progressive enhancement outside Chromium.

### Cited Findings

Speculation Rules

- Support: Chrome 109 (10 January 2023). Not Baseline; [WF] lists Firefox and Safari as unsupported — [WF](https://www.npmjs.com/package/web-features)
- [BCD] is more recent: Safari is listed at 27.3 (beta, no release date) for `<script type=speculationrules>`, `prefetch`, `eagerness`, `tag` and the `Speculation-Rules` header, but not `prerender`. Firefox is "preview" (Nightly only), partial: "Initial support includes prefetch of URL list only", eagerness `immediate` and `moderate` only — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- Mozilla posted an Intent to Prototype for same-origin prefetch on 5 May 2026 (pref `dom.speculation-rules.prefetch.enabled`); cross-origin prefetch is out of scope — [mozilla dev-platform](https://groups.google.com/a/mozilla.org/g/dev-platform/c/gBZYcVxrJN4)
- Eagerness in Chrome: `conservative` fires on pointer or touch down. `moderate` fires after a 200 ms hover on desktop; on mobile since August 2025 it uses viewport heuristics (500 ms after scrolling stops, anchors near the last pointer-down). `eager` fires after a 10 ms hover on desktop and, on mobile since January 2026, 50 ms after a link enters the viewport (before Chrome 143 it behaved like `immediate`). `immediate` fires when the rules are parsed. List rules default to `immediate`, document rules to `conservative` — [Chrome docs: Prerender pages](https://developer.chrome.com/docs/web-platform/prerender-pages)
- Chrome limits: `immediate` allows 50 prefetches and 10 prerenders. Other levels allow 2 prerenders and 2 prefetches (6 prefetches on mobile for `eager` and `moderate`, from Chrome 150), first-in first-out. Chrome skips speculation with Save-Data, low battery in energy saver, constrained memory, or "Preload pages" turned off (uBlock Origin turns it off) — [Chrome docs: Prerender pages](https://developer.chrome.com/docs/web-platform/prerender-pages)
- `prerender_until_script` fetches and renders the page and its subresources but pauses at the first blocking script until the user navigates; pages with no script, or only `async`, `defer` or footer scripts, prerender fully. Origin trial from Chrome 144, announced 23 January 2026; still experimental and not on by default. Browsers without it do not fall back, so pair it with a `prefetch` rule — [Chrome blog: prerender-until-script origin trial](https://developer.chrome.com/blog/prerender-until-script-origin-trial), [Chrome docs: Prerender pages](https://developer.chrome.com/docs/web-platform/prerender-pages)
- Servers can detect speculative requests with the `Sec-Purpose` header; rules can be delivered inline, injected by JS, or with the `Speculation-Rules` HTTP header — [Chrome docs: Implementing speculation rules](https://developer.chrome.com/docs/web-platform/implementing-speculation-rules)
- Adoption, July 2025: speculation rules on 25% of mobile home pages in the top 10 million but 5% of the top 1,000 — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- `No-Vary-Search`: Chrome 121 for speculation-rules prefetch (prerender from 127), Chrome 141 (30 September 2025) and Firefox 154 (18 August 2026) for the HTTP cache; Safari none — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)

Cross-document view transitions

- `@view-transition { navigation: auto }`: Chrome 126 (11 June 2024), Safari 18.2 (11 December 2024), Firefox 162 (scheduled 8 December 2026, release not confirmed). Both the old and new document must opt in — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data); [WF] 3.49.0 still lists Firefox as unsupported — [WF](https://www.npmjs.com/package/web-features)
- Same-document view transitions became Baseline on 14 October 2025 (Chrome 111, Safari 18, Firefox 144) — [WF](https://www.npmjs.com/package/web-features)
- View Transitions is an Interop 2026 focus area, expanded to include cross-document transitions; its Interop 2025 score was 90.8% (Safari 99.2%) — [WebKit: Announcing Interop 2026](https://webkit.org/blog/17818/announcing-interop-2026/)
- `pagereveal` event: Chrome 123, Safari 18.2, Firefox 162 (scheduled) — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)

Back/forward cache

- "1 in 10 navigations on desktop and 1 in 5 on mobile are either back or forward" (Chrome data). All major browsers have a bfcache. Blockers: `unload` listeners (Firefox desktop), `Cache-Control: no-store` on the document (Chrome is working to relax this), a non-null `window.opener`, open IndexedDB transactions, in-flight fetches, and open WebSocket or WebRTC connections in some browsers (Chrome from 149 and Safari do not block on WebSockets). Use `pagehide` instead of `unload`, and refresh stale data on `pageshow` when `event.persisted` is true (page updated 16 October 2026) — [web.dev: bfcache](https://web.dev/articles/bfcache)
- July 2025: 10% of mobile sites still register `unload` handlers (20% of the top 1,000) and 23% send `Cache-Control: no-store` — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)

Resource hints and render blocking

| Feature | Chrome | Safari | Firefox | Baseline | Source |
|---|---|---|---|---|---|
| `fetchpriority` | 103 (Jun 2022) | 17.2 (Dec 2023) | 132 (Oct 2024) | Newly, 29 Oct 2024 | [WF](https://www.npmjs.com/package/web-features) |
| `blocking="render"` | 105 (Sep 2022) | 18.2 (Dec 2024) | no | no | [WF](https://www.npmjs.com/package/web-features) |
| `<link rel="expect">` | 124 (Apr 2024) | 18.2 (Dec 2024) | 162 (scheduled Dec 2026) | no | [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data) |
| `<link rel="modulepreload">` | 66 (2018) | 17 (Sep 2023) | 115 (Jul 2023) | Widely, 18 Mar 2026 | [WF](https://www.npmjs.com/package/web-features) |
| `<link rel="preload">` | 50 | 11.1 | 85 | Widely | [WF](https://www.npmjs.com/package/web-features) |
| `<link rel="prefetch">` | 8 | no | 2 | no | [WF](https://www.npmjs.com/package/web-features) |
| 103 Early Hints, preconnect | 103 (Jun 2022) | 17 (Sep 2023) | 120 (Nov 2023) | n/a | [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data) |
| 103 Early Hints, preload | 103 | **no** | 123 (Feb 2024) | n/a | [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data) |

- Early Hints work over HTTP/2 and later only in Chrome and Safari — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- Early Hints measured: Chrome's documentation cites LCP gains from several hundred milliseconds (Shopify, Cloudflare) up to a second — [Chrome docs: Early Hints](https://developer.chrome.com/docs/web-platform/early-hints)
- Shopify's June 2025 analysis is more cautious: on desktop, pages with 0 or 1 to 3 preloads did best; on mobile, pages *without* Early Hints had better FCP at all percentiles, and LCP degraded with 4 or more preloads. Early Hints "can actually degrade performance on mobile devices". The data is Chromium-only (no iOS). Shopify sends two preconnect hints by default — [Shopify: Early Hints at Shopify](https://performance.shopify.com/blogs/blog/early-hints-at-shopify)
- Early Hints adoption rose from about 1% to about 4% of pages between 2023 and 2025 — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- `fetchpriority="high"` is on 17.3% of mobile LCP images; 16 to 17% of pages still lazy-load their LCP image (July 2025) — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)

### Inferences
- A framework can emit one document-rule speculation block (`prefetch` at `moderate` or `eager`, plus `prerender_until_script` where supported) and `@view-transition` by default, at zero JS cost, and it degrades to a normal navigation elsewhere.
- `prerender_until_script` rewards the architecture this framework is aiming for: a page whose scripts are all `defer`/module prerenders completely without running any JS early.
- Early Hints should be limited to preconnect plus at most one to three preloads (CSS, LCP image), given Shopify's mobile data and Safari ignoring preload hints.
- bfcache eligibility is something a framework can guarantee by construction: never use `unload`, avoid `no-store` on documents by default, close connections on `pagehide`.

### Gaps
- No public measurement found of prefetch or prerender gains for server-rendered sites on Cloudflare (Speed Brain numbers not retrieved).
- Whether Safari 27.3 ships speculation-rules prefetch enabled by default is not confirmed; [BCD] lists a beta version only.
- I did not retrieve the cross-site and credentialed-prefetch restrictions in detail.

## 4. Compression: Brotli, Zstandard, Compression Dictionary Transport, and streaming flush

### Takeaway
Zstandard is now Baseline and is the cheap choice for dynamic HTML (about as fast as gzip with a better ratio), Brotli still gives the best ratio for static assets, and dictionary transport cuts versioned-bundle updates by 97% or more in Chromium and, from November 2026, Firefox. Compression must be flushed per chunk or it defeats streaming.

### Cited Findings
- Cloudflare production test, Q3 2024, average over real traffic: gzip ratio 2.56 at 0.872 ms; Zstandard (level 3) ratio 2.86 at 0.848 ms; Brotli ratio 3.08 at 1.544 ms. Cloudflare describes Zstandard as suited to dynamic content such as HTML (posted 25 September 2024) — [Cloudflare blog: new standards](https://blog.cloudflare.com/new-standards/)
- Zstandard `Content-Encoding`: Chrome 123 (19 March 2024), Firefox 126 (14 May 2024), Safari 26.3 (11 February 2026); Baseline Newly available on 11 February 2026. Brotli is Baseline Widely available — [WF](https://www.npmjs.com/package/web-features)
- Compression Dictionary Transport is RFC 9842, Proposed Standard, September 2025 — [RFC 9842](https://www.rfc-editor.org/rfc/rfc9842)
- Support: Chrome 130 (15 October 2024); Firefox 161 (24 November 2026), including `Use-As-Dictionary`, `dcb` and `<link rel=compression-dictionary>`; Safari none — [WF](https://www.npmjs.com/package/web-features), [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- WebKit: Igalia stated on 18 September 2026 that it is upstreaming an implementation to WebKit; the Firefox and WebKit implementations were described as "still in progress" at that date. Chrome 156 changed dictionary fetches to use a `compression-dictionary` request destination and honour `crossorigin` — [blink-dev: Intent to Ship, CDT updates](https://groups.google.com/a/chromium.org/g/blink-dev/c/wwRF6ZMo9EE)
- Mechanism: a response carries `Use-As-Dictionary: match="/js/app.*.js"`; later matching requests send `Available-Dictionary: :<sha-256>:` and `Accept-Encoding: ..., dcb, dcz`; the server answers `Content-Encoding: dcb` (Brotli) or `dcz` (Zstandard) with `Vary: accept-encoding, available-dictionary`. A standalone dictionary can be fetched at idle with `<link rel="compression-dictionary">` — [MDN: Compression dictionary transport](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport)
- Constraints: dictionaries must be same-origin with the resources that use them, follow HTTP cache partitioning, and may be disabled when cookies are disabled. Browsers silently drop dictionaries taken from HTML documents served with `no-cache` or `max-age=0, must-revalidate` — [MDN: Compression dictionary transport](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport)
- Measured, JS bundle: 272 KB uncompressed, 92.2 KB gzip, 2.6 KB with the previous version as a Zstandard dictionary (97% smaller than gzip). Download time 1 ms vs 161 ms on a cache miss. Lab test with near-identical bundles; "results will vary based on the actual delta" (17 April 2026) — [Cloudflare blog: Shared Dictionaries](https://blog.cloudflare.com/shared-dictionaries)
- Illustrative, Angular 1.7.9 to 1.8.3: about 53 KiB with Brotli, just over 4 KiB with the old version as dictionary (6 March 2024) — [Chrome blog: Shared dictionary compression](https://developer.chrome.com/blog/shared-dictionary-compression)
- For HTML, a custom dictionary holding the common page template, matched to a path such as `/product/*`, lets each response carry only its unique parts; the dictionary must contain no personal data, and the gain depends on many navigations sharing it — [Chrome blog: Shared dictionary compression](https://developer.chrome.com/blog/shared-dictionary-compression)
- Cloudflare shared dictionaries: passthrough mode in open beta on all plans from 30 April 2026 (origin must produce the `dcb`/`dcz` responses); managed and automatic dictionaries are later phases without dates — [Cloudflare blog: Shared Dictionaries](https://blog.cloudflare.com/shared-dictionaries), [Cloudflare changelog, 30 April 2026](https://developers.cloudflare.com/changelog/post/2026-04-30-shared-dictionaries-passthrough-beta/)
- Streaming and compression: gzip and Brotli encoders buffer output until a block fills, so a streamed chunk may not leave the server. Marko's documentation recommends smaller compressor buffers or a flush per chunk (`Z_PARTIAL_FLUSH` for gzip in Node), at a small cost in ratio — [Marko docs: HTML Streaming](https://markojs.com/docs/explanation/streaming)

### Inferences
- A dictionary built from the framework's own shell HTML and runtime would shrink every later navigation for Chromium and Firefox users, and prefetched pages too. This is unmeasured for HTML: all published numbers are for JS bundles.
- On Workers, compression happens at Cloudflare's edge, so the framework's job is to flush chunks at meaningful boundaries and not to compress itself; I did not verify how Cloudflare's edge compressor flushes streamed Worker responses.

### Gaps
- No measured savings found for dictionary-compressed *HTML* on a production site.
- No primary documentation retrieved on Cloudflare's flush behaviour for streamed, compressed Worker responses.
- The Web Almanac 2025 compression adoption figures were not retrieved (page truncated).

## 5. Platform features that replace framework JavaScript

### Takeaway
By December 2026 dialogs, popovers, declarative button actions, exclusive accordions, entry and exit animations, scroll-driven animations, declarative shadow DOM, the Navigation API and same-document view transitions are all Baseline, so a framework can ship them with no component JS. Anchor positioning and customizable `<select>` work in Chrome and Safari but not fully in Firefox; `interestfor`, `<template for>` patching and streaming HTML setters are Chromium-only.

### Cited Findings

Support table. Dates are first stable release. Source for every row unless marked: [WF](https://www.npmjs.com/package/web-features); rows marked † are from [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data).

| Feature | Chrome | Safari | Firefox | Baseline |
|---|---|---|---|---|
| `<dialog>` | 37 | 15.4 (Mar 2022) | 98 (Mar 2022) | Widely (Sep 2024) |
| `<dialog closedby>` | 134 (Mar 2025) | 27.3 beta † | 141 (Jul 2025) | no |
| Popover API | 116 (Aug 2023) | 17 desktop, 18.3 iOS (Jan 2025) | 125 (Apr 2024) | Newly, 27 Jan 2025 |
| `popover="hint"` | 151 (Jul 2026) | no | 153 (Jul 2026) | no |
| Invoker commands (`command`, `commandfor`) | 135 (Apr 2025) | 26.2 (Dec 2025) | 144 (Oct 2025) | Newly, 12 Dec 2025 |
| Interest invokers (`interestfor`) | 142 for the attribute †, 149 for the full feature | no | no | no |
| Anchor positioning, core properties (`anchor-name`, `position-area`, `@position-try`) † | 125 (May 2024) | 26 (Sep 2025) | 147 (Jan 2026) | see note |
| Anchor positioning, full feature | 157 (Nov 2026) | 27 (Sep 2026) | not complete | no |
| Scroll-driven animations | 115 (Jul 2023) | 26 (Sep 2025) | 159 (Oct 2026) | Newly, 27 Oct 2026 |
| `@starting-style` | 117 (Sep 2023) | 17.5 (May 2024) | 129 (Aug 2024) | Newly, 6 Aug 2024 |
| `<details name>` | 120 (Dec 2023) | 17.2 (Dec 2023) | 130 (Sep 2024) | Newly, 3 Sep 2024 |
| `::details-content` | 131 | 18.4 | 143 (Sep 2025) | Newly, 16 Sep 2025 |
| Customizable `<select>` (`appearance: base-select`) | 135 (Apr 2025) | 27 (Sep 2026) | 149 behind flags † | no |
| `content-visibility` | 108 for the full feature (85 for the property †) | 26 (Sep 2025) | 130 (Sep 2024) | Newly, 15 Sep 2025 |
| Container size queries | 105 | 16 | 110 | Widely (Aug 2025) |
| Container style queries | 111 | 18 | 151 (May 2026) | Newly, 19 May 2026 |
| `:has()` | 105 | 15.4 | 121 | Widely (Jun 2026) |
| Form validity pseudo-classes | 10 | 5 | 4 | Widely |
| `field-sizing` † | 123 | 26.2 | 152 (Jun 2026) | n/a |
| `interpolate-size` † | 129 | preview only | no | no |
| Declarative Shadow DOM | 111 (Mar 2023) | 16.4 (Mar 2023) | 123 (Feb 2024) | Widely, 20 Aug 2026 |
| Scoped custom element registries | 146 (Mar 2026) | 26 | 159 (Oct 2026) | Newly, 27 Oct 2026 |
| `moveBefore()` | 133 (Feb 2025) | no | 144 (Oct 2025) | no |
| `setHTMLUnsafe()` / `parseHTMLUnsafe()` | 124 | 26 (17.4 partial) | 128 | Newly, 15 Sep 2025 |
| Sanitizer API (`setHTML()`) | 146 (Mar 2026) | no | 148 (Feb 2026) | no |
| Trusted Types | 83 | 26 (Sep 2025) | 148 (Feb 2026) | Newly, 24 Feb 2026 |
| `<template for>` (out-of-order patching) | 150 (30 Jun 2026) | no | no | no |
| HTML streaming setters (`streamHTML()`, `streamAppendHTML()`, and so on) | 157 (3 Nov 2026) | no | no | no |
| `Response.textStream()` † | 151 (Jul 2026) | no | no | no |
| Navigation API | 102 (May 2022) | 26.2 (Dec 2025) | 147 (Jan 2026) | Newly, 13 Jan 2026 |
| Navigation precommit handlers | 146 | no | 148 | no |
| `scheduler.postTask()` † | 94 | no | 142 (Aug 2025) | no |
| `scheduler.yield()` † | 129 (Sep 2024) | no | 142 (Aug 2025) | no |
| Long Animation Frames API | 123 (Mar 2024) | no | no | no |
| Event Timing `interactionId` (needed for INP) † | 96 | 26.2 (Dec 2025) | 144 (Oct 2025) | n/a |
| `LargestContentfulPaint` entries † | 77 | 26.2 (Dec 2025) | 122 | n/a |
| Soft navigation performance entries | 151 (Jul 2026) | no | no | no |
| URLPattern | 95 | 26 | 142 | Newly, 15 Sep 2025 |
| `requestIdleCallback()` | 47 | no | 55 | no |

- Note on anchor positioning: [WF] requires all 325 compat keys, so it reports Chrome 157 and Safari 27 and no Firefox. [BCD] shows the core properties in Firefox 147, with `position-anchor` correct (initial value `normal`) only from Chrome 151, Firefox 151 and Safari 27 — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- Anchor Positioning and the Navigation API (now with `precommitHandler`) are carried-over Interop 2026 focus areas; new 2026 focus areas include scroll-driven animations, container style queries, dialog and popover additions (`closedby`, `popover="hint"`, `:open`), scoped custom element registries and "Web Compat" (ESM module loading). Published 12 February 2026 — [WebKit: Announcing Interop 2026](https://webkit.org/blog/17818/announcing-interop-2026/)

Declarative partial updates (Chrome)

- Out-of-order streaming: a placeholder is a processing instruction, `<?marker name="x">`, or a range `<?start name="x">…<?end>` wrapping fallback content. A later `<template for="x">` in the same parent replaces it when parsed. Processing instructions do not affect the DOM, so this works inside `<head>` and `<table>`. A template can contain a new marker so the same slot can be patched again — [Chrome docs: Declarative partial updates](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- New insertion methods come in static and streaming pairs: `setHTML`/`streamHTML`, `appendHTML`/`streamAppendHTML`, `prependHTML`, `beforeHTML`, `afterHTML`, `replaceWithHTML`, each with an `Unsafe` variant that skips the sanitizer and takes `runScripts` (default false). Example: `response.body.pipeThrough(new TextDecoderStream()).pipeTo(el.streamHTMLUnsafe())`. `streamHTMLUnsafe` behaves like the main parser and processes `<template for>` as content arrives — [Chrome docs: Declarative partial updates](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- Chrome's page states Chrome 150 for `<template for>`, Chrome 157 in the support badge for the setters but "planned launch in Chrome 155" in the text; [BCD] says 157. Client-side includes (`<template for="footer" src="…">`) are behind a flag. Polyfills: `template-for-polyfill` and `html-setters-polyfill` on npm; the latter buffers instead of streaming (published 19 May 2026, updated 8 September 2026) — [Chrome docs: Declarative partial updates](https://developer.chrome.com/docs/web-platform/declarative-partial-updates)
- The WHATWG HTML spec change is whatwg/html#11818 — [blink-dev: Ready for Developer Testing, Declarative Document Patching](https://groups.google.com/a/chromium.org/g/blink-dev/c/XHv8xd3MBdQ)

### Inferences
- Safe defaults with no fallback needed (Baseline in all three engines): `<dialog>`, popover, `command`/`commandfor`, `<details name>`, `@starting-style`, `:has()`, container queries, declarative shadow DOM, `content-visibility`, Navigation API, same-document view transitions, `setHTMLUnsafe`, Trusted Types.
- Use with a fallback: anchor positioning (Firefox gaps), customizable `<select>` (falls back to a native select by design), scroll-driven animations (Baseline only since October 2026, so older Firefox lacks them), `moveBefore()` and `scheduler.yield()` (no Safari; both are easy to feature-detect).
- `<template for>` plus `streamHTMLUnsafe` is close to a native version of what Turbo Streams, htmx swaps and React's out-of-order Suspense scripts do. It is Chromium-only, so a framework needs its own small inline patcher today and can drop it per browser later. A design that emits the same markers and templates as the standard would make that switch cheap.
- Safari lacks `scheduler.yield`, `requestIdleCallback`, the Sanitizer API and Long Animation Frames, so idle scheduling and safe HTML insertion need fallbacks there.

### Gaps
- No Mozilla or WebKit standards position retrieved for `<template for>` or the streaming setters.
- `hidden="until-found"` and `moveBefore` were missing from the [BCD] paths I queried; `moveBefore` status is from [WF] only.

## 6. Service workers and client caches as a speed layer

### Takeaway
A service worker costs boot time on the first navigation after it has been stopped (about 50 ms on desktop, about 250 ms on mobile, more on slow devices), so it only pays off when it serves from cache or streams a cached shell. Navigation preload (all engines) and static routing (Chrome and Safari 27) remove that cost for requests the worker does not need to handle.

### Cited Findings
- Service worker boot-up is "usually around 50ms", about 250 ms on mobile, and can exceed 500 ms on slow devices. Navigation preload starts the network request in parallel with boot; the request carries `Service-Worker-Navigation-Preload: true` so the server can return different content (for example, a partial without the shell). Support: Chrome 59, Edge 18, Firefox 99, Safari 15.4 — [web.dev: Navigation preload](https://web.dev/blog/navigation-preload)
- A Google presentation gives Android boot-cost percentiles of 8 ms (p50), 80 ms (p75) and 500 ms (p95) when running, and 170 ms (p50) and 940 ms (p95) when the worker was stopped. **Not verified**: from a search summary of the deck, which I did not open — [Google Slides deck](https://docs.google.com/presentation/d/1aoHncqpr-3bC-Wh5yVjL1WO5YHyFiwTdarzDMjdwpuU/htmlpresent)
- Static Routing API: `event.addRoutes()` in the `install` event declares, per `urlPattern`, `requestMethod`, `requestDestination` or `runningStatus`, whether a request goes to `network`, `cache` (optionally a named cache), `fetch-event`, or `race-network-and-fetch-handler`, so "the browser does not need to run a service worker only to fetch responses from a cache". Launched in Chrome 123 — [Chrome blog: Service Worker Static Routing API](https://developer.chrome.com/blog/service-worker-static-routing)
- Static routing support: Chrome 123 (19 March 2024), Safari 27 (14 September 2026), Firefox none — [WF](https://www.npmjs.com/package/web-features)
- `stale-while-revalidate` in `Cache-Control`: Chrome 75, Firefox 68, Safari 14. Cache Storage: Chrome 43, Firefox 41, Safari 11.1 — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- `No-Vary-Search` for the HTTP cache: Chrome 141, Firefox 154, Safari none — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- Chrome builds a full code cache immediately for scripts a service worker adds to Cache Storage during `install`; scripts cached later get a normal code cache from the second load. The full cache is discarded for scripts loaded as ES modules — [V8 blog: Code caching for JavaScript developers](https://v8.dev/blog/code-caching-for-devs)
- TTFB includes service worker startup time — [web.dev: TTFB](https://web.dev/articles/ttfb)

### Inferences
- For a framework whose HTML is rendered at an edge about 50 ms away, a service worker in the navigation path can be slower than the network on a cold start. The safe default is: no service worker, or a worker with navigation preload on and static routes that send navigations straight to the network.
- The pattern "cached shell from the worker, content streamed from the network, concatenated in a `ReadableStream`" still helps repeat visits on slow networks, but it duplicates what speculation rules and the HTTP cache with `stale-while-revalidate` give without any JS.
- The V8 note that install-time code caches are discarded for ES modules weakens the case for a service worker as a script cache in a module-only framework.

### Gaps
- No measurement published in the Chrome static-routing post; no recent (2025 to 2026) primary data on service worker boot cost found.
- I did not retrieve a primary source for streaming composition in a service worker in this session.

## 7. Script loading

### Takeaway
Ship little JS, as external module scripts in chunks of roughly 50 to 100 kB that can be cached and code-cached independently, preload the graph with `modulepreload`, and load handlers on interaction behind a tiny inline event-capturing loader. Fully unbundled ESM is only reasonable for small graphs.

### Cited Findings
- Device gap: executing Reddit's JS took 3 to 4 times longer on a median phone (Moto G4) and more than 6 times longer on a low-end phone (Alcatel 1X) than on a Pixel 3 (25 June 2019) — [V8 blog: The cost of JavaScript in 2019](https://v8.dev/blog/cost-of-javascript-2019)
- V8 starts streaming parse and compile off the main thread once a script reaches 30 kB; split bundles larger than about 50 to 100 kB; avoid inlining scripts over 1 kB because inline scripts miss the external-script code cache; `JSON.parse` is about 1.7x faster than an equivalent object literal for data of 10 kB or more — [V8 blog: The cost of JavaScript in 2019](https://v8.dev/blog/cost-of-javascript-2019)
- Chrome's code cache: cold run compiles; warm (second) run compiles and stores the code cache; hot (third) run skips compilation; the first two runs must fall within 72 hours — [V8 blog: The cost of JavaScript in 2019](https://v8.dev/blog/cost-of-javascript-2019)
- Scripts under 1 KiB are not code-cached. The cache is per script, so any change invalidates the whole script's cache, as does a URL change. A 304 keeps the cache; a 200 clears it. Inline scripts are cached against the whole HTML document. The in-memory isolate cache has about an 80% hit rate — [V8 blog: Code caching for JavaScript developers](https://v8.dev/blog/code-caching-for-devs)
- Unbundled modules are acceptable in production for "fewer than 100 modules" and a dependency depth under 5; an analysis of a roughly 300-module library found bundled loading faster. Unbundled can win on repeat visits because one changed module is one re-fetch. `modulepreload` lets the browser fetch, parse and compile the graph without discovering it one level at a time (18 June 2018) — [V8: JavaScript modules](https://v8.dev/features/modules)
- Support: import maps Baseline Widely (Chrome 89, Firefox 108, Safari 16.4). Multiple import maps: Chrome 133 (February 2025), Safari 18.4 (March 2025), Firefox none. `modulepreload` Baseline Widely since 18 March 2026. `fetchLater()`: Chrome 135 (April 2025) only — [WF](https://www.npmjs.com/package/web-features)
- Dictionary compression changes the unbundled trade-off: a new bundle version compressed against the old one is a few kB (section 4) — [Cloudflare blog: Shared Dictionaries](https://blog.cloudflare.com/shared-dictionaries)
- Qwikloader is about 1 kB minified, runs in under 5 ms on mobile, and should be inlined. It registers global listeners; when an event bubbles to it, it walks the event path for `on:<event>` attributes, builds a module URL from the attribute and `q:base`, imports the module and calls the named symbol — [Qwik docs: Qwikloader](https://qwik.dev/docs/advanced/qwikloader)
- Angular's event replay uses the JSAction library (Angular's event-dispatch primitives): it captures interactions before hydration, stores them in an "Event Contract", and re-dispatches them after hydration; it supports native events such as `click`, `mouseover` and `focusin` — [Angular docs: Hydration](https://angular.dev/guide/hydration)
- Scripts created from JS are invisible to the preload scanner; a `<script async src>` tag in markup is found early. Preloading a script raises its priority from Low to High and can contend with more important resources — [web.dev: preload scanner](https://web.dev/articles/preload-scanner)

### Inferences
- A loader in the Qwik and JSAction style (about 1 kB inline, delegated listeners on the document, handler modules named in attributes, replay after import) gives an interactive page before any framework code loads, and lets `prerender_until_script` prerender the page fully if the loader is the only inline script and is itself deferred. Whether an inline loader counts as a "blocking script" for `prerender_until_script` needs testing.
- On the first click, a handler module costs one round trip to the edge (section 8) unless it was `modulepreload`ed or prefetched on hover or visibility, so the loader should preload on `pointerenter`/`focusin` and at idle.
- Many small modules suit HTTP/3 plus dictionaries plus per-file code caching, but keep each file above 1 KiB (code-cache floor) and the graph shallow or fully listed with `modulepreload`.

### Gaps
- No current per-kB parse and compile cost on a 2025 to 2026 mid-range phone found; the V8 figures are from 2019 and Alex Russell's 2026 article gives budgets, not per-kB costs.
- No measurement found of bundled versus unbundled ESM over HTTP/3 specifically.
- Firefox and Safari bytecode-cache behaviour not researched.

## 8. Interaction latency: what feels instant, and edge round trips versus client JS

### Takeaway
The targets are a visible response within 100 ms (with handlers finishing in 50 ms) and INP under 200 ms. A round trip to a nearby edge costs roughly 50 to 100 ms at the median to P75, which fits inside the INP budget only if the page gives immediate local feedback first; it cannot fit the 100 ms "instant" budget on slower networks.

### Cited Findings
- RAIL: complete a user-initiated transition within 100 ms to feel instant; process input within 50 ms, because idle work in 50 ms chunks can already delay input by 50 ms; give feedback for anything longer than 50 ms. Perception: 0 to 100 ms feels immediate; 100 to 1,000 ms feels like continuous flow; beyond 1,000 ms users lose focus — [web.dev: RAIL](https://web.dev/articles/rail)
- INP good threshold is 200 ms at the 75th percentile, and it ends at the next paint, not at the completed result — [web.dev: INP](https://web.dev/articles/inp)
- Cloudflare states that 95% of the world's Internet-connected population is within 50 ms of one of its data centres. This is Cloudflare's own claim on its network page — [Cloudflare: Global Network](https://www.cloudflare.com/network/)
- Measured TCP connection time to Cloudflare from real users (trimean of P25, P50, P75) was 50 ms, against 51 ms for Fastly, in August 2026 data; Cloudflare was fastest in 74% of the top 1,000 networks (published 2 October 2026) — [Cloudflare blog: network performance, Birthday Week 2026](https://blog.cloudflare.com/network-performance-birthday-week-2026/)
- P75 round-trip time for web users is about 100 ms in 2026, down from about 110 ms a year earlier — [Infrequently Noted: The Performance Inequality Gap, 2026](https://infrequently.org/2025/11/performance-inequality-gap-2026/)
- Client-side cost for comparison: median mobile lab TBT is 1,916 ms during load (July 2025), and mobile INP is good on 77% of sites against 97% on desktop — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- Field evidence that server round trips are compatible with good INP: htmx sites pass INP 98.6% of the time (p75 108 ms, 355 sites), against 67.5% for Next.js (December 2026, all devices) — [corewebvitals.io: Frameworks by INP](https://www.corewebvitals.io/state-of-cwv/explorer/technologies/frameworks/by-inp/all)
- With `eager` speculation rules, Chrome starts a prefetch after a 10 ms hover on desktop, and `conservative` starts at pointer-down, which moves the round trip ahead of the click — [Chrome docs: Prerender pages](https://developer.chrome.com/docs/web-platform/prerender-pages)

### Inferences
- INP measures time to the *next paint*, so an interaction that paints local feedback at once (pressed state, optimistic value, skeleton) and then awaits the server scores well however long the server takes. Optimistic UI is therefore a metric fix as well as a perception fix; the true wait still has to stay under about 1 s to feel continuous.
- Budget for one server-driven interaction on the P75 network: about 100 ms RTT on a warm connection, plus Worker compute, plus parse and paint. That lands around 150 to 250 ms: fine for navigation-like actions (open, submit, filter), too slow for typing, dragging, toggles and menus, which should be handled by platform features (section 5) or local JS.
- A TCP connect time of 50 ms is one round trip, so it approximates RTT to the nearest PoP at the median. The request must stay on a warm connection; a cold connection adds one to two more round trips.
- The htmx result is suggestive, not proof: 355 sites, self-selected, with desktop included.

### Gaps
- No controlled study found comparing perceived speed of edge round-trip interactions with client-side rendering on low-end devices.
- Cloudflare publishes no P50/P95 RTT-to-PoP distribution in the posts I read; the 95%-within-50 ms figure is unaudited.
- No primary source retrieved on optimistic UI and its measured effect.

## 9. Images and fonts as LCP factors (brief)

### Takeaway
The LCP element is an image on about three quarters of mobile pages, and most sites still fail to prioritise it; a framework that emits `fetchpriority="high"`, intrinsic sizes, AVIF sources and metric-matched fallback fonts by default fixes the most common LCP and CLS faults.

### Cited Findings
- LCP element is an image on 76.0% of mobile pages and text on 23.7% (July 2025). LCP image formats: JPG 57%, PNG 26%, WebP 11%, AVIF 0.7%. Only 17.3% of mobile LCP images have `fetchpriority="high"`; about 16 to 17% of pages lazy-load the LCP image; 62% of mobile pages have at least one unsized image — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- 87% of mobile pages use web fonts; 15 to 16% preload a font — [Web Almanac 2025, Performance](https://almanac.httparchive.org/en/2025/performance)
- AVIF is Baseline Widely available since 25 July 2026 (Chrome 85, Firefox 113, Safari 16.4, Edge 121). Preloading responsive images (`imagesrcset`) is Baseline Widely since June 2026. `loading="lazy"` is Baseline Widely. `font-display` is Baseline Widely — [WF](https://www.npmjs.com/package/web-features)
- `size-adjust` in `@font-face`: Chrome 92, Firefox 92, Safari 17. `ascent-override`: Chrome 87, Firefox 89, Safari preview only, so the full set of font metric overrides is not Baseline — [BCD](https://www.npmjs.com/package/@mdn/browser-compat-data)
- The LCP image must be in markup with a plain `src` to be found by the preload scanner; a CSS background LCP image needs a preload — [web.dev: preload scanner](https://web.dev/articles/preload-scanner)

### Inferences
- An image component should require width and height, default to lazy loading except for one image marked as priority, and emit `fetchpriority="high"` for that one.
- Fallback-font matching can rely on `size-adjust` everywhere, but not on `ascent-override` in Safari.

### Gaps
- No measured LCP effect of `fetchpriority` or AVIF retrieved in this session.

## 10. Case studies of very fast sites

### Takeaway
The fast sites I could document share one recipe: server-rendered HTML streamed early, little JS, prefetch before the click, and aggressive caching. Solid primary evidence was thin for most of the named examples.

### Cited Findings
- GOV.UK: removing jQuery (about 30 KiB) in March 2022 cut blocking time by 11% at the 75th percentile and 10% at the 95th — [web.dev: GOV.UK drops jQuery](https://web.dev/articles/gov-uk-drops-jquery)
- McMaster-Carr: Wes Bos lists four techniques: prefetching HTML, inlined CSS, fixed-size images and `pushState`, on a roughly 15-year-old stack — [Wes Bos: Why is this website so fast](https://wesbos.com/tip/why-is-this-website-so-fast)
- McMaster-Carr, secondary write-ups (**not verified** against the site): HTML is prefetched on link hover; only the changing part of the page is swapped; ASP.NET backend; a CDN and Squid cache HTML; a service worker caches HTML; fonts and logo are preloaded — [DEV Community summary](https://dev.to/svsharma/the-surprising-tech-behind-mcmaster-carrs-blazing-fast-website-speed-bfc)
- NextFaster (a McMaster-Carr-style demo in Next.js 15): page shells are precomputed and served statically from the edge with dynamic data such as the cart streamed in afterwards (Partial Prerendering); mutations use Server Actions; over 1 million product pages. Hosting for 1 million page views over 20 October to 11 November 2024 cost $513.12 — [GitHub: ethanniser/NextFaster](https://github.com/ethanniser/NextFaster)
- Marko (eBay): streaming since 2014; in-order streaming flushes up to each `<await>`; out-of-order streaming uses placeholders and a small script to reorder — [Marko docs: HTML Streaming](https://markojs.com/docs/explanation/streaming)
- Airbnb: early flush of the head gave about 100 ms better FCP on every page tested (**not verified**, article returned 403) — [Airbnb Engineering](https://medium.com/airbnb-engineering/improving-performance-with-http-streaming-ba9e72c66408)
- htmx sites as a class have the best INP pass rate of the frameworks tracked: 98.6% (December 2026, 355 sites) — [corewebvitals.io: Frameworks by INP](https://www.corewebvitals.io/state-of-cwv/explorer/technologies/frameworks/by-inp/all)
- Linear (local-first): third-party analyses describe a local copy of workspace data in IndexedDB with in-memory observable models, writes applied locally first and queued for background sync, and a server that sends incremental sync deltas. **Not verified** against Linear's own material — [reverse-linear-sync-engine](https://github.com/Aslam97/reverse-linear-sync-engine)
- HEY and Basecamp (Hotwire): Turbo "speeds up page changes and form submissions" by swapping server-rendered HTML and streams partial updates, without custom JS — [Turbo](https://turbo.hotwired.dev/)

### Inferences
- McMaster-Carr's hover prefetch and partial swap are now available declaratively: speculation rules at `eager` or `moderate`, cross-document view transitions, and (Chromium) `<template for>` patching.
- NextFaster's static shell plus streamed dynamic holes maps directly to an edge Worker that returns a cached shell and streams the rest; the difference is how much JS arrives with it.
- Linear shows the opposite trade: instant interactions by paying a large up-front sync and JS cost, which suits a long-lived app session and not a content or commerce page.

### Gaps
- No primary source retrieved for Wikipedia, Astro showcase sites, HEY's JS payload, or eBay's measured gains from streaming.
- The NextFaster README does not document its hover prefetch and image preloading, which are widely described elsewhere; I did not verify them in its source.
- No field Core Web Vitals pulled from CrUX for any named site.
