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
- List public indexable routes in the sitemap. Set `sitemapLastModified` in [site discovery config](../apps/web/src/config/site-discovery.config.ts) using mount-relative, locale-specific paths and the date each page last changed materially. Omit unknown dates.
- Set `contentSignals` in site discovery config to publish the site owner's choices for `ai-train`, `search`, and `ai-input` in `robots.txt`. If Cloudflare manages robots or Markdown, check the final responses for conflicting directives, challenges, or cache rules after release.
- Scaffolding clears the template's sitemap dates and Content Signals so maintainers can publish their own.
- Test a production build. Fetch HTML and Markdown at the same URL and inspect the response headers and body. Open the public pages with JavaScript disabled and check the HTML, metadata, and machine-readable files by structure and behavior so the tests survive changes to site copy.

See [TanStack Start's GEO guide](https://tanstack.com/start/latest/docs/framework/react/guide/geo), the [Sitemaps protocol](https://www.sitemaps.org/protocol.html), [Content Signals](https://contentsignals.org/), and [Cloudflare Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
