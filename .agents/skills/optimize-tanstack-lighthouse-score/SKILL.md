---
name: optimize-tanstack-lighthouse-score
description: Diagnose Lighthouse and Core Web Vitals regressions in TanStack Start and TanStack Router apps. Improve rendering, hydration, assets, runtime work, and route transitions using production traces.
---

# Optimize TanStack Lighthouse score

## Workflow

1. **Baseline.** Identify the app's render modes, routes, deployment adapter, production commands, and resolved versions of Start, Router, React, the bundler, and optional integrations. Record comparable production measurements before editing. Inspect the initial response, the actual LCP element, and whether essential content and links work with JavaScript disabled. Follow the [audit procedure](references/lighthouse-audit-workflow.md) for traces, metrics, and reporting.
2. **Diagnose.** Use the response, waterfall, bundle graph, main-thread trace, and affected interactions to locate the bottleneck. State the evidence, likely metric impact, implementation cost, and regression risk. Inspect the target's installed package exports and types or corresponding framework docs before using a version-sensitive API.
3. **Optimize.** Eliminate work before deferring it. Render meaningful content early, prioritize resources the user needs, and apply speculative loading only where it helps. Favor progressive enhancement, native controls, and existing framework capabilities. Preserve design, functionality, accessibility, SEO, locales, and auth. Never detect benchmark tools, hide legitimate content, or postpone needed work to escape the measurement window. Follow the [code comment policy](../../comments.md) when editing source in tsu-stack.
4. **Validate.** Rebuild production output, repeat comparable measurements, inspect artifacts, and run the relevant behavior and regression checks. Include the first use of anything deferred and a representative longer session for ongoing work.
5. **Report.** Include baseline and after measurements, bottlenecks, changes and files, trade-offs, remaining work, and measurement gaps. Label projected benefits as expected and identify behavior verified by tests separately from performance measured by traces.

## Choose references by bottleneck

| When you find                                                                                 | Read                                                                       |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Slow HTML, missing localized or crawlable content, or public pages that block on private data | [Rendering and prerendering](references/rendering-and-prerendering.md)     |
| Startup CPU, oversized route graphs, or controls that lose their first interaction            | [Hydration and code splitting](references/hydration-and-code-splitting.md) |
| Late or oversized LCP images, theme asset duplication, font blocking, or shifts               | [Images and fonts](references/images-and-fonts.md)                         |
| Animation jank, early shader work, or idle GPU and CPU usage                                  | [Animations and WebGL](references/animations-and-webgl.md)                 |
| Slow transitions, redundant requests, overbroad subscriptions, or stale data                  | [Routing and data fetching](references/routing-and-data-fetching.md)       |
| Production-only bundle, cache, compression, or mount-path problems                            | [Build and deployment](references/build-and-deployment.md)                 |
| A regression pass for the changes you made                                                    | [Optimization checklist](references/optimization-checklist.md)             |
