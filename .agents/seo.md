# Route SEO

Use the [app SEO helper](../apps/web/src/shared/lib/seo.ts) in TanStack Start route `head()`. The app owns its typed site config, title template, locale defaults, default Open Graph image, and shell links. Keep `@tsu-stack/seo` env-independent.

- Give each public page its own title, description, and route-relative `alternates.canonicalPath`. Pass `params.locale` with alternates. Use loader data for dynamic metadata and resolve localized copy at request time.
- Pass the deployment mount as the site’s `basePath`. Keep route paths mount-relative so the helper can put the mount before the locale in canonical, alternate, and Open Graph URLs.
- Use `robots: { index: false, follow: false }` for private or internal surfaces. Set `includeDocumentMeta: true` only in the root. Route metadata is explicit.
- Override images only when a page has a better asset. Pass JSON-LD objects through `jsonLd` so the SEO helper can serialize them safely. The app supplies localized site identity to the root head.

## Public discovery and agents

- Serve meaningful public content in the initial HTML. Give each page one main heading and use consecutive heading levels. Keep the canonical URL, document language, and Open Graph metadata in the HTML. Defer interactive enhancements so the content can render without them.
- Apply scanner findings that fit the app's purpose. Keep private-app defaults useful. Public About and Contact pages, API references, source-code metadata, and business details require an owner decision.
- Use the TanStack Start `llms.txt` route for a short summary, when-to-use guidance, and links to verified public resources. Rewrite the usage message for the generated app's purpose before publishing. Attribute any retained template resources and label sample testimonials as examples.
- Derive the agent index from app config and published routes. Feed the same content into HTML, Markdown, and JSON-LD where it overlaps. Keep the FAQ tied to the visible questions and answers. Use explicit setup commands from the page's config so animation cues stay presentation-only.
- Set `contentSignals` in [app config](../apps/web/src/config/app.config.ts) to publish the owner's choices for `ai-train`, `search`, and `ai-input` in `robots.txt`. The generator clears these choices. For a mounted app, coordinate the domain-root `robots.txt` with the deployment owner. Robots directives express crawler preferences. Access control belongs at the server.

## HTTP representations

- Keep Markdown blocks in the page slice's `content/` directory and export the block provider through its public entry. Add the mount-relative path to `publicMarkdownPaths` in app config. Use it in `canonicalPath` and in the typed renderer registry in the [server entry](../apps/web/src/server.ts). The SEO helper uses the same config to advertise the direct Markdown URL. Keep the serializer in the server-only `@tsu-stack/seo/discovery/markdown` export.
- Serve HTML by default. Honor `Accept` for registered pages, preserve existing `Vary` values, and include `Accept` on negotiated responses. Direct URLs such as `/index.md` serve Markdown independently of `Accept`.
- On Workers, derive `run_worker_first` from the same page paths in [Vite config](../apps/web/vite.config.ts). Use the `ASSETS` binding for prerendered HTML and fall back to Start when the asset is missing. Confirm that the proxy or CDN sends requests to the negotiator before serving an HTML asset. See [Cloudflare's asset binding documentation](https://developers.cloudflare.com/workers/static-assets/binding/).
- When enabling Markdown 404s, pass the handler's supplied request through middleware and into Start. It can retry a `406` as HTML to confirm a page 404. Preserve status `404`, explain the missing page, and link to the agent index or sitemap. HEAD uses the negotiated status and headers with an empty body. Preserve API responses and missing direct Markdown resources.

## API discovery

- Keep OpenAPI opt-in. Match `ENABLE_OPEN_API_DOCS` in the web build and API runtime on Node.js. On Workers, set it during the build, which adds the matching non-secret runtime variable. Rebuild when it changes so prerendered links and `llms.txt` agree with the API.
- Use `apiDiscoveryPaths` from `@tsu-stack/api/discovery` for web and API links. Publish the spec at `<api-base>/openapi.json` when enabled. Keep routing and environment access inside their owning apps.
- Define stable operation IDs, summaries, tags, input and output schemas, and expected errors in the existing oRPC procedures. Document cookie authentication for protected procedures and verify that the handlers enforce it.
- Keep Hono's default 404 for unmatched API requests. Keep existing oRPC errors for requests that reach a procedure.

## Project identity

- Set public identity once in `projectIdentity`. Derive public links and JSON-LD from the same data. Set `VITE_WEB_URL` to the deployment's actual public URL, including its mount. Use that input for canonicals and structured data across hosts. The generator carries over the selected name and credits the template in the README.
- Configure repository, documentation, and support URLs only when the owner wants to publish them. Use real public channels for contact. When adding a publisher, use `createPublisherJsonLd` with an absolute ID and pass the same ID to `createWebsiteJsonLd`. Pass JSON-LD objects to `generateAppSeo` for safe script serialization. See the [SEO package API](../packages/seo/README.md).
- Review both legal documents before setting `publishedLegalPages`. Until then, the routes show a review notice, send `noindex`, and stay out of the sitemap. Use the app's actual data practices and publish a support email only with owner approval.

## Add, change, or delete a public page

- When adding an indexable page, set `staticData.sitemap` in its TanStack route definition. Use `{ lastModified: sitemapDate("2026-11-28") }` when the date is known. Use `{}` when the page belongs in the sitemap and the date is unknown. Leave the property unset for private or non-indexable routes. For dynamic pages, derive sitemap entries from published records and their modification dates.
- When page content, links, or structured data change materially, update the date in that route. A single date covers all locales. Use a locale-keyed object when translations changed on different dates. Use the content's actual modification date. Build dates and request times create false freshness signals.
- Keep sitemap metadata on the route so removing it removes the entry. Derive the inventory from `routeTree` and share canonical URL normalization with route metadata. A separate URL-to-date map can keep stale paths after a rename or deletion. Use `NavigateTo` for static app links and `FileRouteTypes["fullPaths"]` for TanStack route and prerender references.
- When moving or deleting a page, regenerate the route tree and fix typed references. Review navigation, canonicals, locale links, prerender settings, Markdown registration, and `llms.txt` for references to the old URL. Verify the sitemap and linked discovery resources against the production build.

## Verify a production build

- Open public pages with JavaScript disabled. Check the main content, canonical and alternate links, Open Graph tags, and JSON-LD. Check that private routes stay out of search indexes and the sitemap.
- Request HTML and Markdown at the same URL. Inspect status, content type, `Vary: Accept`, and the body after redirects. Check direct Markdown URLs, an unknown web page with a Markdown body and a working discovery link, and a bodyless HEAD response.
- Fetch `robots.txt`, `sitemap.xml`, and `llms.txt`. Follow their public links and compare sitemap URLs with the pages' canonicals. If OpenAPI is enabled, fetch the spec and verify the documented auth contract.
- Use the [production smoke tests](testing.md#production-smoke) for build behavior. If a live scanner reports a failure after preview passes, compare edge and origin responses. Check the deployed robots directives, cache behavior, and whether the WAF returns a challenge to the affected crawler.

See [TanStack Start's GEO guide](https://tanstack.com/start/latest/docs/framework/react/guide/geo), the [Sitemaps protocol](https://www.sitemaps.org/protocol.html), [Content Signals](https://contentsignals.org/), and [Cloudflare Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
