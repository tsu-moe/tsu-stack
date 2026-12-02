# Route SEO

Use the [app SEO helper](../apps/web/src/shared/lib/seo.ts) in TanStack Start route `head()`. The app owns its typed site config, title template, locale defaults, default Open Graph image, and shell links. Keep `@tsu-stack/seo` env-independent.

- Give each public page its own title, description, and route-relative `alternates.canonicalPath`. Pass `params.locale` with alternates. Use loader data for dynamic metadata and resolve localized copy at request time.
- Pass the deployment mount as the site’s `basePath`. Keep route paths mount-relative so the helper can put the mount before the locale in canonical, alternate, and Open Graph URLs.
- Use `robots: { index: false, follow: false }` for private or internal surfaces. Set `includeDocumentMeta: true` only in the root. Route metadata is explicit.
- Override images only when a page has a better asset. Pass JSON-LD objects through `jsonLd` so the SEO helper can serialize them safely. The app supplies localized site identity to the root head.

## Public discovery and agents

- Serve meaningful public page content in the initial HTML. Give each page one main heading and use consecutive heading levels within sections. Keep the canonical URL, document language, and Open Graph metadata in that response. Pick JSON-LD types that describe the actual site and use real URLs for public profiles or projects.
- Keep localized Markdown blocks in the page slice and export the block provider through its public entry. Declare the mount-relative path in [public Markdown config](../apps/web/src/config/public-markdown.config.ts) and register its provider in [the server entry point](../apps/web/src/server.ts). Use `createMarkdownPageRenderer` to serialize those blocks. The SEO helper advertises the direct URL from the registered path. On Workers, derive Worker-first paths from the same config and serve prerendered HTML through the static asset binding.
- Publish `llms.txt` through a TanStack Start server route. Use a title, a short summary, specific guidance on when to use the site, and links to public resources that exist. Link to the public issue or support channel when it is relevant. Add About and Contact pages only at the maintainer’s request and publish contact details or addresses only when supplied for public use.
- Keep `llms.txt` content in [agent index config](../apps/web/src/config/agent-index.config.ts). Reuse localized page content across HTML, Markdown, and structured data. Store commands intended for readers as explicit data, since display cues in a terminal demo can include variant-specific examples.
- Set `contentSignals` in [site discovery config](../apps/web/src/config/site-discovery.config.ts) to publish the site owner's choices for `ai-train`, `search`, and `ai-input` in `robots.txt`. Scaffolding clears these choices. If Cloudflare manages robots or Markdown, check the final responses for conflicting directives, challenges, or cache rules after release.
- Test a production build. Fetch HTML and Markdown at the same URL and inspect the response headers and body. Open the public pages with JavaScript disabled and check the HTML, metadata, and machine-readable files by structure and behavior so the tests survive changes to site copy.

## Add, change, or delete a public page

- When adding an indexable page, set `staticData.sitemap` in its TanStack route definition. Use `{ lastModified: sitemapDate("2026-11-28") }` when the date is known. Use `{}` when the page belongs in the sitemap and the date is unknown. Leave the property unset for private or non-indexable routes. For dynamic pages, derive sitemap entries from published records and their modification dates.
- When page content, links, or structured data change materially, update the date in that route. A single date covers all locales. Use a locale-keyed object when translations changed on different dates. Use the content's actual modification date. Build dates and request times create false freshness signals.
- Keep sitemap metadata on the route so it moves or disappears along with the page. A URL-keyed record with a broad string type accepts stale paths when pages are renamed or deleted and duplicates paths for locales. For cross-route references, use `NavigateTo` for static app URLs and `FileRouteTypes["fullPaths"]` for TanStack route paths.
- When moving or deleting a page, regenerate the route tree and fix typed references. Review navigation, canonicals, locale links, prerender settings, Markdown registration, and `llms.txt` for references to the old URL. Verify the sitemap and linked discovery resources against the production build.

See [TanStack Start's GEO guide](https://tanstack.com/start/latest/docs/framework/react/guide/geo), the [Sitemaps protocol](https://www.sitemaps.org/protocol.html), [Content Signals](https://contentsignals.org/), and [Cloudflare Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
