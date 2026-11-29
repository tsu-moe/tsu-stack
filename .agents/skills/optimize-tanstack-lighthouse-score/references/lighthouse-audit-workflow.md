# Lighthouse audit workflow

## Establish a production baseline

1. Map representative routes by rendering mode and access: public landing, localized pages, content-driven pages, authenticated flows, and meaningful client transitions. Record resolved package versions, Git revision, build mode and commands, mount path, adapter, fixture and login state, browser and Lighthouse versions, viewport, CPU/network throttling, and host or region. Use disposable services and documented build inputs for local benchmarking.
2. Build and serve the actual production artifact. Benchmark equivalent cold navigations with the same routes, viewport, throttle, cache and cookie settings. Measure warm cache and client navigation separately where relevant. Run several times when possible, such as three to five runs, and retain raw results, medians, and a spread. Keep local fixture runs and deployed edge results separate because infrastructure affects them.
3. Fetch the raw initial response without browser scripts. Check status, redirects, cache and content headers, first HTML bytes, identity and locale, main text, links, image candidates, styles, and metadata in the response. Then open the page with JavaScript disabled and exercise essential content and links.
4. Gather the Chrome Network waterfall, a Performance trace and build asset stats. Inspect the actual LCP element, request initiator, priorities, payload sizes, long tasks, layout shifts, hydration work, and third-party activity. Record the first interaction with deferred UI and a representative navigation or scroll. Use React Profiler if render attribution needs it and use the same production profiling setup for comparisons.

## Attribute the bottleneck before editing

| Metric      | What to inspect                                                                                                          | Typical decision                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| TTFB        | Redirects, DNS/TLS, connection reuse, proxy/cache result, server duration, backend spans                                 | Remove avoidable redirects or request-time work, or move safe pages and assets to static delivery.          |
| FCP         | First painted text, image, or other content, HTML arrival, blocking styles/fonts and parser work                         | Send real HTML earlier and trim resources required for first paint.                                         |
| LCP         | Actual element by viewport. For images, time to first byte, resource load delay and duration, then render delay          | Improve the longest phase. Fix visibility or main-thread blockers when the resource is already early.       |
| TBT         | Startup main-thread tasks and their owners. Lighthouse sums portions over 50 ms between FCP and its interactivity window | Remove unnecessary JS, separate cold chunks, and make necessary work interruptible or appropriately scoped. |
| CLS         | Shift entries, affected elements, images, fonts, personalization, route and hydration transitions                        | Reserve the space and stabilize the initial state. Check later shifts as well as initial navigation.        |
| Speed Index | Filmstrip and visual completeness over time                                                                              | Fix delayed visibility, render-blocking resources, or an unhelpful loading shell.                           |
| INP         | Real interactions and input delay, handler time and presentation delay                                                   | Reduce competing tasks and expensive render/layout. Test first-use latency before adding deferral.          |

Lighthouse navigation provides controlled lab metrics, including LCP and CLS for its measurement window. TBT is a startup diagnostic for responsiveness. Measure field INP through eligible real-user data such as RUM or CrUX, and use lab interaction traces to investigate causes. Report Core Web Vitals (LCP, INP and CLS) at the field p75 by device and route segment where enough data exists. Separate a single lab measurement from a population result. Record Lighthouse version and applicable audit score weights when comparing scores. Prioritize demonstrated user impact, effort, and regression risk.

### Trace forced reflow to the geometry read

Open the Forced reflow insight in a mobile production trace. Use its source locations and the `Layout` or `UpdateLayoutTree` stacks to find the actual DOM read and its caller. A shared React or component-library chunk may appear at the top even when an application effect triggers the work. Resolve the line and column against the matching emitted asset or source map. Separate synchronous reflows from normal browser layout and compare the attributed work across runs. [Chrome Forced reflow insight](https://developer.chrome.com/docs/performance/insights/forced-reflow)

Prefer geometry already supplied by `IntersectionObserver` and `ResizeObserver` over synchronous reads during hydration. A resize observer delivers an initial notification for a rendered element, so check whether an eager measurement is redundant. If synchronous reads are essential, group them before DOM writes. Check components hidden by responsive CSS too. Their hydration and focus initialization can still query layout. Where supported, match a media-based hydration boundary to the CSS breakpoint and verify initial HTML, first use, and resizing across the breakpoint.

## Validate and report

Repeat the same measurements and route checks on a fresh production build. Record any environment, fixture, adapter, or route differences. Use the [optimization checklist](optimization-checklist.md) for relevant behaviors. Inspect work shifted to scroll, first interaction, or later in the session. Preserve functionality across users and measurement runs.

For a concise report, group changes by their measured bottleneck and list affected files. For each relevant metric record route, device, profile, baseline median and spread, after median and spread, and delta. Include concrete supporting evidence such as a request eliminated, a chunk moved, a long task reduced, or a shift source resolved. Include trade-offs, regressions checked, remaining bottlenecks, next experiments, and unavailable measurements. Use `expected` for directional benefits supported by source or design only and `unmeasured` when results were unavailable. Treat user-reported historical scores as context unless there are comparable artifacts.

[Lighthouse performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) · [Core Web Vitals](https://web.dev/articles/vitals) · [Optimize LCP](https://web.dev/articles/optimize-lcp)
