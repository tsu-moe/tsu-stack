# @tsu-stack/seo

Build TanStack Start head metadata and serve discovery responses. The package takes site and route values from the application and works independently of its environment.

## Route metadata

Use `generateTanStackStartSeo` from `@tsu-stack/seo` in a route's `head()`. It accepts a `TanStackStartSeoSite` and optional route values. The result can include the title, description, canonical and alternate links, robots directives, Open Graph and Twitter tags, and JSON-LD scripts. The title template applies to the document, Open Graph, and Twitter titles.

- Set `baseUrl` to the origin and `basePath` to the mount. Pass an app-relative `alternates.canonicalPath`. Canonical and alternate URLs place the mount before the locale prefix.
- Use loader data for dynamic titles, descriptions, and images. Use `robots: { index: false, follow: false }` for internal routes.
- Set `includeDocumentMeta: true` at the root to add document defaults such as charset and viewport. Add app shell links and resources in the app.
- Set `markdownAlternate: true` for a canonical page with a registered Markdown version. The root alternate is `/index.md`. Other direct URLs append `.md` to the page path.

See the [app wrapper](../../apps/web/src/shared/lib/seo.ts) for site and locale defaults.

## JSON-LD

Import builders from `@tsu-stack/seo/json-ld`. Pass the objects to `generateTanStackStartSeo` through `jsonLd`. The helper serializes them safely inside script tags and skips `undefined` entries.

- `createWebsiteJsonLd` describes a website.
- `createPublisherJsonLd` describes a person or organization. Use an absolute ID and pass the same value as the website's `publisherId`.
- `createFaqJsonLd` takes the visible questions and answers and returns `undefined` for an empty list.

## Discovery responses

Use `@tsu-stack/seo/discovery` for these capabilities.

- Build robots and sitemap responses. Use `sitemapDate` to validate a calendar date in `YYYY-MM-DD` format. Pass localized TanStack routes to `getIndexableSitemapEntries`. An empty `staticData.sitemap` includes the page without a modification date. The route can supply one date for all versions or a date per locale.
- Register mount-relative paths with `createPageRepresentationHandler` for HTML and Markdown negotiation on GET and HEAD. Conflicting registrations throw. With a `renderNotFound` provider, pass the request supplied by the handler to the app so it can confirm a missing HTML page.
- Use `getNegotiatedPagePaths` to route matching Worker requests through the handler before static routing. Provide the asset binding for prerendered HTML.

Use `@tsu-stack/seo/discovery/markdown` from server-only code. Use `createMarkdownPageRenderer` with page-owned blocks and `createLlmsTextResponse` for the agent index. For the starter's route and deployment wiring, see [Route SEO](../../.agents/seo.md).
