# Routing and data fetching

## Start likely navigation early · TanStack Router

**Diagnose.** Record a throttled click-to-content trace, including hover or focus, on popular links. Identify the first code or data request, any series of dependent requests, and how much speculative traffic goes unused. Inspect route guards even if loaders seem cheap.

**Apply.** Use intent preloading on likely internal links where measured lead time helps, adjusting delay or disabling it per link for costly routes, dense link lists, or expensive authenticated work. Verify supported hover, focus, and touch triggers in the installed Router. Keep preloaded work read-only with bounded server cost. Start independent essential requests in parallel and scope `loaderDeps` to the search inputs that affect data. Keep the loader available early as described in [Hydration and code splitting](hydration-and-code-splitting.md). Preserve normal anchor semantics. Enable scroll restoration where appropriate and account for long lists, virtual scrollers, and layout that changes after the route settles.

Use `defaultPreload: "intent"` for a router-wide default or `preload="intent"` to opt in a targeted set of links. Use the app's typed Router `Link` with `to`, including any locale-aware wrapper, so intent and click resolve the same destination. A composed navbar item should forward refs and event props to the anchor. The built-in strategy handles hover and keyboard focus with a short delay, 50 ms by default in current Router versions, and starts immediately on touch. It cancels pending timers on pointer leave or blur. Start with that delay and tune `preloadDelay` only if traces show excessive speculative requests or too little lead time. [TanStack Router preloading](https://tanstack.com/router/latest/docs/guide/preloading)

Use ordinary anchors for external or document-only destinations. For a section link into another route, give Router the destination with `to` and `hash` so it can warm that route. Use `preload={false}` when the section is on the current page and already rendered. Inspect guards as well as loaders because intent can run `beforeLoad` before a click.

**Expected and verify.** Route content can appear sooner after intent. Preloading may increase requests, CPU and server load before a click, affecting initial LCP or later interactions. Compare link intent to first request, click to meaningful rendering, repeated navigations, requests when the user never clicks, and back/forward scroll and focus. Measure route-transition timing directly because it may fall outside a standard Lighthouse navigation audit.

## Give freshness one owner · Router with optional TanStack Query

**Diagnose.** Trace SSR, dehydration, initial client mount, hover, navigation, focus and reconnect for each important query key. Look for two caches fetching independently, mismatched keys, oversized dehydrated data, duplicated session reads, short-lived QueryClients, or fresh server results that the browser immediately re-fetches.

**Apply.** For simple data, use the Router loader cache with intentional freshness, retention, and invalidation. With TanStack Query, put a QueryClient in router context and use the same query options and key in the loader and component. Include relevant locale, params, and account scope in keys. Let Query own freshness. Versions that support `defaultPreloadStaleTime: 0` can use it so Query decides whether to fetch when Router re-runs preloaded loader work. Router retention and navigation rules still apply. Wire the installed SSR integration to the same client and provider. Instantiate a client per server request and keep a stable browser client across Suspense and navigations. Share only data safe to serialize into that document.

Await data that defines the route or protects access. For optional data, use a supported prefetch, streaming, or mount-time query with explicit error handling and sensible retry and abort behavior. Pick `staleTime` and revalidation triggers per data class. Auth, rapidly changing content, and offline workflows need explicit policies. Invalidate or clear identity-sensitive caches at the appropriate account transitions. Keep memory-only caching if reload persistence provides little user value.

If a prerender process keeps running after its pages are written, check for timers from finite Query garbage collection. A request-scoped client can skip scheduled GC when the client becomes unreachable at the end of the request. Process-wide caches still need bounded retention.

**Expected and verify.** Fewer duplicate requests can lower SSR and navigation latency, reduce network contention affecting LCP, and prevent refetch-driven shifts. More reuse can present stale data and increase memory. Verify cold/warm cache, concurrent SSR requests for different accounts, hydration without an immediate redundant fetch, mutations, expiry, retry behavior, and cache cleanup. Compare request counts and transition traces.

## Subscribe to the smallest useful state · Router, React and optional Query

**Diagnose and apply.** Use React Profiler on navigation and state changes. Select a pathname instead of a complete location, or a stable scalar instead of a large record. Keep selectors pure and enable suitable structural sharing for stable compatible data. Router selector structural sharing and Query result structural sharing are separate settings. Avoid expensive deep comparison of huge payloads, and confirm how the installed versions handle non-JSON values. Prefer a stable SSR initial state and derive values directly when route data already contains them. Put browser media or storage behavior after SSR or give it a deterministic handoff. Coarsen high-frequency scroll or resize state to meaningful transitions.

Use React Compiler if the installed React and toolchain support it and profiling shows unnecessary commits. Review compilation coverage, rules, and runtime output. It cannot remove network, shader, or DOM layout work, and it may skip ineligible components. Measure before adding manual memoization or changing compilation globally.

When background telemetry competes with page traffic, inspect its initiators and retry behavior. Batch and bound noncritical browser events if the logging system permits it, and read existing identity state without triggering auth requests for enrichment. Check delivery and drop rates during failure and disconnect. Retain required audit events and keep sensitive data out of payloads.

**Expected and verify.** Fewer commits and less reconciliation can reduce long tasks and improve INP on affected interactions. Selectors can hide needed changes when their equality or inputs are wrong. Check real update behavior and compare commits, task duration, and input-to-paint traces. Include back/forward and locale changes.

[Router preloading](https://tanstack.com/router/latest/docs/guide/preloading) · [Router Query integration](https://tanstack.com/router/latest/docs/integrations/query) · [Query defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults) · [React Compiler](https://react.dev/learn/react-compiler/introduction)
