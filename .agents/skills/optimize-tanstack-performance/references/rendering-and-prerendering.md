# Rendering and prerendering

## Build an explicit public route inventory · TanStack Start

**Diagnose.** Compare initial-response HTML and production TTFB across public, localized, private, and content-driven routes. Look for request-time work on stable pages, crawler omissions, redirect loops, or an SPA shell where a page should provide meaningful text, links, and metadata.

**Apply.** Prerender public pages whose complete build-time output is safe to serve to every visitor and whose publishing cadence fits the build. Keep request-specific, protected, or high-churn pages on SSR with their existing guards. A public static shell can progressively enrich itself with an optional private widget. For a dynamic page, await the content needed for its heading, metadata, and LCP, then consider streaming independently useful secondary content where the runtime supports it. Selective SSR controls where route data and components render. Check parent behavior before changing a child. Keep SSR enabled for public content that needs HTML.

For Start versions that expose these options, pass concrete paths through the plugin's `pages` list with `prerender.enabled` at the appropriate levels. Turn off `autoStaticPathsDiscovery` and `crawlLinks` when the explicit inventory should be authoritative. Generate the default-locale canonical path and supported prefixed variants from locale configuration. Add aliases only if the framework and host serve them safely. Deduplicate, normalize to the router's trailing-slash behavior, and keep public URL, generated file, adapter mount, and canonical mapping consistent. Keep feeds, sitemap, robots, and similar endpoints in the inventory only when their output is public and suitable for generation.

For example, a localized legal page linked only from a language menu can be missed by a crawl. Put its canonical paths in the build list and check that the sitemap, locale alternates, and generated files agree under the deployed mount.

**Content-driven extension.** For published database or CMS records, use the target's build hook or a prebuild step to produce a deterministic manifest of published slugs and available translations. Use least-privilege read access, encode path segments, exclude drafts and private records, and validate collisions, redirects, and empty results. Render from the same content snapshot where feasible. Bound concurrency and the number of generated paths. Fail clearly on enumeration errors or use an explicit SSR fallback. Tie rebuilds or supported revalidation to publish, edits, deletion, and translation changes. Use SSR for inventory too large, too volatile, or too sensitive to build reliably. Preview and authenticated content require their own request-time policy.

For routes shaped like `/articles/:slug/` and `/:locale/articles/:slug/`, a build step can read one validated public row per available translation and write a sorted list of concrete paths. Feed the manifest to Start:

```ts
const pages = validatedPublicPaths.map((path) => ({ path, prerender: { enabled: true } }));
const start = tanstackStart({
  pages,
  prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false }
});
```

Validate that each path matches an actual public route and resolves successfully. A localized row can have its own slug and publication state. Supplied paths must match the target router's mount and slash handling during the build.

**Expected and verify.** Static delivery can reduce TTFB and carry through to FCP, LCP, and Speed Index. Costs include build time, artifact size, origin fetches during builds, and freshness lag. Fetch representative production URLs directly with JavaScript disabled, then check generated files, status and redirect chains, language, localized links, canonical and alternate URLs, and SEO metadata. Test both the mount root and deep paths. Change or remove a sample record and verify what gets rebuilt, removed, or served through SSR.

## Move optional identity and data below the public shell · Start and optional auth

**Diagnose.** Trace the public request and its first navigation. Look for session or database calls in the root loader, request middleware, global observers, and speculative preloads. Compare signed-in and signed-out initial HTML. An unawaited global query can still start work and compete with critical rendering or affect dehydration.

**Apply.** Render a stable anonymous public shell, resolve optional identity in its owning widget, and reserve space if guest and signed-in controls differ. Put mandatory session checks on protected subtrees and enforce authorization again at server data and mutation boundaries. Share the session query with passive consumers rather than giving each provider a fetch policy. Keep build-time rendering free of request cookies and private data, and give any build bypass an explicit build-only scope. A route guard can improve navigation UX while the server remains responsible for access. Use provider cookie or session caches only within acceptable revocation windows and use authoritative checks for sensitive actions as required.

For example, a public navigation bar can render guest controls and resolve identity after mount. A telemetry provider can observe that same cached value without starting a second lookup, while protected routes still check the session on the server. [Original auth-query change](https://github.com/tsu-moe/tsu-stack/commit/388ab9e1f3b21e8e73c7ca4059f1cf73a42e11a9)

**Expected and verify.** Removing incidental queries can lower TTFB on dynamic public pages and reduce startup requests on both static and dynamic pages. Identity may appear later and stale UI may need recovery on focus, reconnect, or sign-out. Check that anonymous HTML contains zero private data, early optional requests are bounded, guards and APIs remain protected on direct navigation, and critical authorization rejects stale or revoked sessions. Verify cache policy at the serving layer using the [deployment guide](build-and-deployment.md).

[TanStack Start static prerendering](https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering) · [Selective SSR](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr)
