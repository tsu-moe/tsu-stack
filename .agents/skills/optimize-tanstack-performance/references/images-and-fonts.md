# Images and fonts

## Put the measured LCP resource on the early path · Browser

**Diagnose.** Identify the LCP element in a trace for each important viewport and theme. Split image LCP into TTFB, load delay, resource duration, and render delay. Inspect the request initiator, initial and final priority, `currentSrc`, transferred bytes, and whether a reveal or client render keeps the loaded element from painting. The visual hero can be text on some layouts.

**Reuse the app's image pipeline.** Look for established image components, loaders, build plugins, and CDN or proxy configuration. Use the existing optimizer for the asset type. Prefer the app's wrapper where available so the image follows its URL, transformation, caching, and placeholder conventions. Verify that it emits crawlable initial HTML and supports the dimensions, responsive candidates, and priority hints the image needs. If a hint is missing, pass it through the existing component where practical. Use native markup for a direct image when the app has no suitable pipeline.

For example, in an app that wraps Oh Image with an imgproxy loader, use that wrapper for images served through imgproxy. If the wrapper accepts pre-generated `srcSet` candidates for bundled images, pass them through the same component so those assets can be served directly.

**Apply.** Put an LCP image in the initial HTML as an `img` or `picture` where possible. Use eager loading and high fetch priority for the measured critical candidate when the waterfall supports it. Keep the actual rendering of LCP text and images free of opaque startup states, hydration gates, and unnecessary blur or delayed reveals. When discovery is otherwise delayed, consider a matching responsive preload. Use the same URL, `imagesrcset`, `imagesizes`, and request mode where applicable so the preload is reused. When normal HTML discovers the image early, test before adding any preload. Blanket high priority will compete with CSS, fonts, and other critical requests.

For predictable images, generate candidates by width and format during asset preparation or build where the existing pipeline supports it. Use accurate width descriptors and a `sizes` expression matching real slot widths and breakpoints. The rendered HTML should expose the same browser hints whether it comes from an image component or native markup.

```html
<img
  src="/media/preview-1280.webp"
  srcset="/media/preview-640.webp 640w, /media/preview-1280.webp 1280w, /media/preview-1920.webp 1920w"
  sizes="(min-width: 70rem) 62rem, 90vw"
  width="1920"
  height="1080"
  loading="eager"
  fetchpriority="high"
  alt="Dashboard showing weekly activity"
>
```

Use width/height and a stable CSS aspect ratio for the intended layout, including placeholders and art-directed crops. Use lazy loading for genuinely offscreen images and evaluate `decoding="async"` for those images. For LCP, compare default decoding and async in traces before choosing. WebP or AVIF can reduce bytes and may carry encoding, decode, and compatibility costs. Fixed local assets can bypass request-time transformations. Keep a cached image service where a variable or user-generated library needs it. Confirm transformations, cache keys, quality, and cache misses at the host.

If the LCP image already downloads early but a reveal delays its paint, remove the reveal from the critical image and remeasure render delay. A higher network priority cannot shorten that wait.

**Expected and verify.** Better discovery and smaller candidates target LCP and Speed Index, while reserved dimensions primarily protect CLS. Compare cold mobile and desktop waterfalls at real DPRs, selected candidates, decoded image quality, requests made before paint, and asset URLs under a non-root mount. Check offscreen lazy images on fast scroll. If a smaller transfer does little for LCP, recheck element render delay.

## Match theme asset discovery to theme selection · Browser

**Diagnose.** On cold loads test both first visit and persisted theme. CSS-hidden images may still be fetched, especially eager images discovered before CSS applies. Look for duplicate downloads, a high-priority hidden image, or a theme switch that forces late layout.

**Apply.** Prefer one asset that works across themes where design allows it. Use `picture` media selection when the OS preference is the source of truth. When an explicit setting can override the OS, keep markup deterministic and pick a theme strategy that matches that setting from first paint, such as server-selected markup for a theme cookie and a compatible HTML cache policy. For local-storage themes, use an early minimal initializer with safe defaults, storage error handling, valid attributes and `color-scheme`, and the deployment's CSP nonce or hash policy. An eager default plus a lazy alternate can be a deliberate compromise when the default dominates. Test for wasted default downloads and late LCP in the saved alternate theme. Consider theme-neutral decorative logos or a CSS color/mask for graphics that permit it. Keep accessibility semantics and asset geometry consistent. Scope any hydration-warning suppression narrowly to the intentionally mutated attribute.

**Expected and verify.** Theme-aware delivery can reduce bytes and improve LCP or visual stability. A cookie-driven response can fragment caches, and an early script can be blocked by CSP or disagree with the runtime theme provider. Check requests, screenshot filmstrips, system theme, override, disabled storage, and keyboard-driven theme changes. Verify a theme switch leaves the layout and focus stable.

## Serve only the fonts needed for early paint · Browser

**Diagnose.** Inspect which face, weight, and script render the actual early text. Check discovery time, connection setup, duplicate preloads, invisible text, and shifts between fallback and loaded glyph metrics.

**Apply.** Self-host WOFF2 and choose a variable face if it is smaller than the weights the app needs. Use verified character subsets and `unicode-range` so unneeded scripts can stay cold. Keep appropriate fallback glyph coverage. Preload the smallest genuinely critical subset with `rel="preload" as="font" type="font/woff2" crossorigin` and the exact CSS URL. Leave other weights, scripts, and families to CSS discovery unless a trace justifies priority. `font-display: swap` gives readable fallback text and can cause reflow. Compare metric-compatible fallback faces and optional `size-adjust` or ascent/descent overrides. Consider `optional` where retaining fallback for that visit is acceptable. Measure self-hosting against existing infrastructure, TLS, caching, and licensing constraints.

**Expected and verify.** Removing unnecessary font work can improve FCP, text LCP and Speed Index. A close fallback protects CLS. Verify the preload is used once and leaves bandwidth for the actual LCP asset. Test real localized glyphs, slow connections, rendered text geometry before and after swap, and COEP/CORS/MIME behavior for your hosting layout.

[Optimize LCP](https://web.dev/articles/optimize-lcp) · [Best practices for fonts](https://web.dev/articles/font-best-practices)
