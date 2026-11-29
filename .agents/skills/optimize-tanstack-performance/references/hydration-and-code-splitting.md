# Hydration and code splitting

## Preserve SSR HTML while deferring expensive enhancement · TanStack Start

**Diagnose.** Use a production trace to locate startup React and script tasks. Check the chunk initiator and execution time, first-use latency on slow networks, and the SSR HTML before any outer component updates. A hydrated ancestor can change while a child boundary waits.

**Apply.** Keep LCP content and frequently used or essential controls on the initial path. Use native links and disclosures when they provide the required behavior. For independently usable, expensive below-the-fold widgets, render full HTML with the same initial locale, props, and state on server and client. Place the hydration trigger outside the cold boundary or use a built-in strategy. Reserve responsive space for real fallback states such as a cold client navigation. Load near enough to meet first use, and let critical interaction take precedence over speculative work. Treat downloading and attaching handlers as separate choices. Prefetch when there is a credible lead time and bandwidth, then hydrate on proximity or intent. Each boundary adds coordination and potential chunk overhead.

For example, render an FAQ with native `<details>` when its only behavior is disclosure. A setup guide whose selected step also updates a separate preview may need a hydration boundary and first-input handling. Check that the answer text or step content is still in the initial HTML.

Check the installed Start versions, transformation plugin, and exported strategies first. Where supported, an illustrative boundary with path-specific tuning is:

```tsx
import { Hydrate } from "@tanstack/react-start";
import { interaction, visible } from "@tanstack/react-start/hydration";

<Hydrate
  when={interaction({ events: ["focusin", "click"] })}
  prefetch={visible({ rootMargin: "400px" })}
  fallback={<div aria-hidden="true" style={{ minHeight: "12rem" }} />}
>
  <ComparisonWidget />
</Hydrate>;
```

For a custom trigger, use one-shot `IntersectionObserver` on a stable wrapper with a margin based on measured download and CPU time. Where supported, feed its result into `condition(...)` and allow an outer focus or click handler to enable the same condition. Fall back to immediate hydration when observation is unavailable. Confirm how the installed strategy behaves on parent updates, SSR reloads, client navigation, and chunk failure. Routers without Start's boundary API can still use native SSR controls, route splitting, and on-demand enhancement without replacing meaningful HTML with a client-only placeholder.

## Handle input while a boundary is cold · Browser and Start

**Apply when** a user's first action changes React-owned widget state that would otherwise be lost. Prefer installed framework replay for supported event types. For a custom bridge, capture a narrowly scoped activation in the hydrated wrapper, record a stable target ID and logical action, prevent the default only when delivery can be preserved, and request hydration once. On completion drain intent once, clear bookkeeping before dispatch, and act only if the target still exists. Restore focus with `preventScroll` if the old node was replaced and focus fell to the body. Preserve any focus the user moved elsewhere. Provide a usable native fallback when a deferred chunk cannot load. Avoid generic click replay for navigation, submissions, clipboard, or other actions that can double-execute or require a trusted user gesture.

**Expected and verify.** Deferred boundaries can reduce startup TBT and improve LCP or Speed Index when CPU-bound. Slow hydration at first use can increase interaction latency and hurt INP. Check keyboard Tab, Enter and Space, touch, early input during a throttled load, rapid repeats, no double toggles, focus and scroll retention, and an ancestor state update before hydration. Confirm SSR markup stays visible, layout remains stable, and there are no recoverable hydration warnings. A normal click after hydration alone cannot prove replay works.

## Split cold code and narrow global work · Router and bundler

**Diagnose and apply.** Follow production import edges and modulepreloads from the entry. With file-based routes, inspect the installed Router or Start plugin's actual split behavior before configuring it. Keep matching, small guards, validators, and loaders available early enough to start data fetches. Prefer supported automatic component splitting or a lazy route module with `getRouteApi` for typed hooks. Avoid exporting split components from eager route modules or importing cold features through eagerly consumed barrels. Within a route, use dynamic imports for optional features such as an account menu needed only after identity is known. Give the loading UI a stable layout and the failure path a recovery. Consider keeping very small or always-used modules together to avoid extra round trips.

Measure what top-level providers import, render, and fetch. Scope providers to their consumers and use passive subscriptions for observers that merely react to cached state. Check the production module graph for devtools, schema adapters, animation libraries, and shared package side effects. The dependency manifest alone only shows availability. Preserve runtime validation and see [Build and deployment](build-and-deployment.md) for bundle and stripping checks.

**Expected and verify.** Smaller startup graphs can reduce bytes, parse time and TBT, and occasionally improve FCP or LCP. Split points can introduce route-entry waterfalls or leave cold controls waiting. Compare production route chunks, requested and evaluated code, slow-network deep links and client transitions, and first input before and after. Test loading and error behavior as well as the steady state.

[Start deferred hydration and replay options](https://tanstack.com/start/latest/docs/framework/react/guide/deferred-hydration) · [Router automatic code splitting](https://tanstack.com/router/latest/docs/guide/automatic-code-splitting)
