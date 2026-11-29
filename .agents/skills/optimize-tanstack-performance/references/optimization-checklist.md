# Optimization checklist

Use the checks that cover the changed boundaries. Keep a raw baseline and after evidence for any metric claim.

- **Rendering.** Check raw HTML and scripts-disabled use, supported locales, canonical links and metadata, redirects, 404s, and direct entry at the root and a non-root mount. Check missing content paths and public publishing or revalidation behavior if affected.
- **Hydration.** Check unhydrated markup, a parent update while the boundary waits, a cold client transition, slow or failed chunks, stable dimensions, and any warnings or console errors. Trigger first use from keyboard and touch on a slow connection. Verify one action, correct focus, and usable fallback.
- **Assets and layout.** Verify the real LCP element and candidate priority at typical widths and DPRs, fixed slot geometry, first paint in light and dark themes, theme and locale switching, font glyph coverage, and no unintended requests or shifts.
- **Motion.** Verify reduced motion, static fallback, scroll and focus behavior, offscreen and hidden-tab activity, clean unmounts, and WebGL failures where relevant. Check sustained CPU and responsiveness.
- **Navigation and data.** Verify direct and linked navigation, history and scroll, request counts after hover and focus, Query refresh on required events, invalidation, protected redirects, signed-in and signed-out UI, and backend authorization. Use distinct sessions where cache isolation matters.
- **Production.** Build the real target, run focused existing tests, and inspect live or preview response headers, compression, cache keys, origin and static routes, mounted asset MIME, and production chunks. Verify deploy-specific behavior at its actual serving layer when possible.
- **Report.** Link the before/after results, note comparable conditions, record measurement gaps, and explain remaining costs and follow-up work.
