# @tsu-stack/seo

Build SEO metadata for TanStack Start route `head()` functions. Pass your site configuration and route values to `generateTanStackStartSeo`. The helper returns a head object and uses only the values you pass.

## Public API

```ts
import {
  generateTanStackStartSeo,
  type GenerateTanStackStartSeoParams,
  type TanStackStartSeoAlternates,
  type TanStackStartSeoSite
} from "@tsu-stack/seo";
```

## What it generates

The output from `generateTanStackStartSeo` can include the following fields and tags.

- `title`
- `description`
- Open Graph tags
- Twitter card tags
- canonical links
- alternate locale links
- `robots` and `googlebot` meta tags
- optional `application/ld+json` script tags
- optional root document tags such as `charset` and `viewport`

## Basic setup

Define a typed site configuration in your app.

```ts
import { type TanStackStartSeoSite } from "@tsu-stack/seo";

const site = {
  applicationName: "Example App",
  baseUrl: "https://example.com",
  defaultDescription: "An example application using route-level SEO helpers.",
  defaultImages: [
    {
      alt: "Example App",
      height: 630,
      type: "image/png",
      url: "https://example.com/og/index.png",
      width: 1200
    }
  ],
  defaultTitle: "Example App",
  siteName: "Example App",
  titleTemplate: "%s | Example App"
} satisfies TanStackStartSeoSite;
```

If your app runs under `/web`, set `basePath: "/web"` and use the site origin for `baseUrl`. Set each route's `canonicalPath` relative to that base path. The helper places the base path before the locale prefix in canonical, alternate, and Open Graph page URLs.

If you share locale defaults across routes, add an app wrapper that passes those defaults to the helper.

```ts
import {
  type GenerateTanStackStartSeoParams,
  generateTanStackStartSeo,
  type TanStackStartSeoAlternates
} from "@tsu-stack/seo";

type AppSeoOptions = Omit<GenerateTanStackStartSeoParams, "alternates" | "site"> & {
  alternates?: Omit<TanStackStartSeoAlternates, "baseLocale" | "locales">;
};

export function generateAppSeo({ alternates, ...options }: AppSeoOptions) {
  return generateTanStackStartSeo({
    ...options,
    alternates: alternates
      ? {
          ...alternates,
          baseLocale: appConfig.i18n.baseLocale,
          locales: appConfig.i18n.locales
        }
      : undefined,
    site
  });
}
```

## Common use cases

### Root route

Set `includeDocumentMeta: true` only in the root route.

```ts
head: () =>
  generateAppSeo({
    includeDocumentMeta: true
  });
```

The helper adds `charset`, `viewport`, and `x-dns-prefetch-control` alongside the SEO tags. It also adds `application-name` when the site configuration provides it.

### Static page

```ts
head: ({ params }) =>
  generateAppSeo({
    alternates: {
      canonicalPath: "/privacy-policy",
      locale: params.locale
    },
    description: "Read the privacy policy for Example App.",
    title: "Privacy Policy"
  });
```

### Dynamic page

```ts
head: ({ loaderData, params }) =>
  generateAppSeo({
    alternates: {
      canonicalPath: `/articles/${params.slug}`,
      locale: params.locale
    },
    description: loaderData.article.summary ?? `Read ${loaderData.article.title} on Example App.`,
    images: loaderData.article.coverImage
      ? [
          {
            alt: loaderData.article.title,
            url: loaderData.article.coverImage
          }
        ]
      : undefined,
    openGraphType: "article",
    title: loaderData.article.title
  });
```

### Noindex routes

Set `robots.index` and `robots.follow` to `false` for routes such as auth pages, dashboards, internal pages, and search pages.

```ts
head: ({ params }) =>
  generateAppSeo({
    alternates: {
      canonicalPath: "/account",
      locale: params.locale
    },
    robots: {
      follow: false,
      index: false
    },
    title: "Account"
  });
```

### Passing JSON-LD scripts

Build the JSON-LD object in your app and serialize it before passing it to the helper.

```ts
head: () =>
  generateAppSeo({
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Example App"
        })
      }
    ]
  });
```

## Title template behavior

The helper applies `titleTemplate` to three fields.

- Document title
- `og:title`
- `twitter:title`

With `title: "Articles"` and `titleTemplate: "%s | Example App"`, all three fields use `Articles | Example App`.

If you omit `title`, the package uses `site.defaultTitle`.

## Limitations

- Configure `sitemap.xml`, `robots.txt`, prerendering, and server rendering in the app. The helper builds route `head()` objects.
- Pass values from route params, locale state, loader data, or environment variables through the app. The package has no dependency on `packages/env`.
- Add favicon, sitemap, stylesheet, and preload links in the app shell or the route that owns them.
- Set root document tags with `includeDocumentMeta`. Set title, description, and other route metadata on the route that owns it.
- Pass the final serialized JSON-LD payload. The helper includes the script as supplied.
- The helper uses `canonicalPath`, `baseUrl`, optional `basePath`, and the locale configuration to build canonical and alternate links.
- Keep one site configuration per app. For multiple brands or hosts, have the app wrapper select the configuration.

## Recommended integration pattern

- Keep one typed `site` object in a shared SEO module.
- Use one `generateAppSeo` wrapper to pass locale defaults.
- Set `includeDocumentMeta: true` in the root route.
- Set `title`, `description`, `robots`, and `canonicalPath` in the route that owns them.
