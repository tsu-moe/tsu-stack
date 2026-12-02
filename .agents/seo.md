# Route SEO

Use the [app SEO helper](../apps/web/src/shared/lib/seo.ts) in TanStack Start route `head()`. The app owns its typed site config, title template, locale defaults, default Open Graph image, and shell links. Keep `@tsu-stack/seo` env-independent.

- Give each public page its own title, description, and route-relative `alternates.canonicalPath`. Pass `params.locale` with alternates. Use loader data for dynamic metadata and resolve localized copy at request time.
- Pass the deployment mount as the site’s `basePath`. Keep route paths mount-relative so the helper can put the mount before the locale in canonical, alternate, and Open Graph URLs.
- Use `robots: { index: false, follow: false }` for private or internal surfaces. Set `includeDocumentMeta: true` only in the root. Route metadata is explicit.
- Override images only when a page has a better asset. Pass JSON-LD objects through `jsonLd` so the SEO helper can serialize them safely. The app supplies localized site identity to the root head.

## Public discovery and agents

- Serve meaningful public page content in the initial HTML. Give each page one main heading and use consecutive heading levels within sections. Keep the canonical URL, document language, and Open Graph metadata in that response. Pick JSON-LD types that describe the actual site and use real URLs for public profiles or projects.
- Check whether each scanner finding applies to the site. Keep generated defaults useful for private apps. Add public pages, APIs, and business details only when the project owner needs them.
- Publish `llms.txt` through a TanStack Start server route. Give it a title, a short summary, when-to-use guidance, and links to verified public resources. Keep template resources visibly attributed.
- Derive the agent index from app config and published routes. Reuse page content across HTML, Markdown, and structured data. Store commands intended for readers as explicit data, since display cues in a terminal demo can include variant-specific examples.
- Set `contentSignals` in [app config](../apps/web/src/config/app.config.ts) to publish the site owner's choices for `ai-train`, `search`, and `ai-input` in `robots.txt`. Scaffolding clears these choices. If Cloudflare manages robots or Markdown, check the final responses for conflicting directives, challenges, or cache rules after release.

## HTTP representations

- Keep Markdown blocks in the page slice and export the block provider through its public entry. Declare the mount-relative path in [app config](../apps/web/src/config/app.config.ts). Register the provider with `createMarkdownPageRenderer` in [the server entry point](../apps/web/src/server.ts). The SEO helper advertises the direct Markdown URL. On Workers, derive Worker-first paths from the same config and serve prerendered HTML through the asset binding.
- Serve HTML by default. Honor the client's `Accept` preferences for registered pages and send `Vary: Accept` for negotiated responses. A direct Markdown URL always serves its Markdown representation.
- When an app opts into Markdown 404s, pass the handler's supplied request to the app. The handler can retry a rejected Markdown request as HTML to confirm a page 404. Keep the 404 status and link to the homepage and available public resources. Return an empty body for HEAD.

## API discovery

- Set `ENABLE_OPEN_API_DOCS=true` during the web build to publish the API contract. The build passes the flag to the Worker. Use `<api-base>/openapi.json` for the machine-readable spec. Rebuild the web app after changing the flag so navigation and the agent index match the API.
- Define stable operation IDs, summaries, tags, input and output schemas, and expected errors in the existing oRPC procedures. Document cookie authentication for protected procedures and verify that the handlers enforce it.
- Keep Hono's default 404 for unmatched API requests. Keep existing oRPC errors for requests that reach a procedure.

## Project identity

- Set the name and optional public details in [app config](../apps/web/src/config/app.config.ts). Set the public deployment URL with `VITE_WEB_URL`, including its mount. Scaffolding uses the selected project name and credits the template in the generated README.
- Configure repository, documentation, and support URLs only when you want to publish them. Add a publisher entity only when its real name and type are known. Publish a support email only when the owner supplies one for public use.
- Review both legal documents before setting `publishedLegalPages`. Until then, the legal routes show an owner-review notice and stay out of the sitemap. Use the deployment's actual data practices and legal details when preparing those documents.

## Add, change, or delete a public page

- When adding an indexable page, set `staticData.sitemap` in its TanStack route definition. Use `{ lastModified: sitemapDate("2026-11-28") }` when the date is known. Use `{}` when the page belongs in the sitemap and the date is unknown. Leave the property unset for private or non-indexable routes. For dynamic pages, derive sitemap entries from published records and their modification dates.
- When page content, links, or structured data change materially, update the date in that route. A single date covers all locales. Use a locale-keyed object when translations changed on different dates. Use the content's actual modification date. Build dates and request times create false freshness signals.
- Keep sitemap metadata on the route so it moves or disappears along with the page. A URL-keyed record with a broad string type accepts stale paths when pages are renamed or deleted and duplicates paths for locales. For cross-route references, use `NavigateTo` for static app URLs and `FileRouteTypes["fullPaths"]` for TanStack route paths.
- When moving or deleting a page, regenerate the route tree and fix typed references. Review navigation, canonicals, locale links, prerender settings, Markdown registration, and `llms.txt` for references to the old URL. Verify the sitemap and linked discovery resources against the production build.

## Verify a production build

- Open public pages with JavaScript disabled. Check the main content, canonical and alternate links, Open Graph tags, and JSON-LD. Check that private routes stay out of search indexes and the sitemap.
- Request HTML and Markdown at the same URL. Check status, content type, `Vary: Accept`, and content. Check direct Markdown URLs and repeat the missing-page request with HEAD.
- Fetch `robots.txt`, `sitemap.xml`, and `llms.txt`. Follow their public links and compare sitemap URLs with the pages' canonicals. If OpenAPI is enabled, fetch the spec and verify the documented auth contract.
- Assert structure and behavior in tests. Use the default routes and keep the tests independent of locale names, translated copy, and optional project details.

See [TanStack Start's GEO guide](https://tanstack.com/start/latest/docs/framework/react/guide/geo), the [Sitemaps protocol](https://www.sitemaps.org/protocol.html), [Content Signals](https://contentsignals.org/), and [Cloudflare Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
