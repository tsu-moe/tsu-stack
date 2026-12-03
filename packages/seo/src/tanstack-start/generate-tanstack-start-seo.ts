import { getMarkdownPath } from "#@/discovery/utils/markdown-path.util";
import { createJsonLdScript } from "#@/json-ld/utils/create-json-ld-script.util";
import { resolveRelativePathToAbsoluteUrl } from "#@/shared/utils/resolve-relative-path-to-absolute-url.util";
import {
  type GenerateTanStackStartSeoParams,
  type TanStackStartSeoHead,
  type TanStackStartSeoMetaTag
} from "#@/tanstack-start/types/seo.type";
import { buildOpenGraphImageMeta } from "#@/tanstack-start/utils/build-open-graph-image-meta.util";
import { formatTanStackStartRobotsContent } from "#@/tanstack-start/utils/format-tanstack-start-robots-content.util";
import { formatTanStackStartTitle } from "#@/tanstack-start/utils/format-tanstack-start-title.util";
import { generateTanStackStartAlternateLinks } from "#@/tanstack-start/utils/generate-tanstack-start-alternate-links.util";
import { isDefined } from "#@/tanstack-start/utils/is-defined.util";

/**
 * Builds a TanStack Start route `head()` result with title, description, social
 * cards, optional robots directives, and safely serialized `jsonLd` objects.
 * Pass `alternates` to emit canonical and localized alternate links. Set
 * `site.baseUrl` to the public origin and `site.basePath` to the deployment mount.
 * Keep `canonicalPath` relative to that mount with its locale prefix omitted.
 * Use `includeDocumentMeta` on the root route for charset and viewport tags.
 *
 * @example
 * ```ts
 * import { createFileRoute } from "@tanstack/react-router";
 * import { generateTanStackStartSeo } from "@tsu-stack/seo";
 *
 * export const Route = createFileRoute("/guides")({
 *   head: () =>
 *     generateTanStackStartSeo({
 *       site: {
 *         baseUrl: "https://example.com",
 *         basePath: "/web",
 *         defaultTitle: "Example",
 *         titleTemplate: "%s | Example"
 *       },
 *       title: "Guides",
 *       description: "Find setup and troubleshooting guides.",
 *       alternates: {
 *         canonicalPath: "/guides",
 *         baseLocale: "en",
 *         locale: "en",
 *         locales: ["en", "de"]
 *       }
 *     })
 * });
 * ```
 */
export function generateTanStackStartSeo({
  alternates,
  description,
  images,
  includeDocumentMeta = false,
  jsonLd,
  markdownAlternate,
  openGraphType = "website",
  robots,
  scripts,
  site,
  title
}: GenerateTanStackStartSeoParams): TanStackStartSeoHead {
  const resolvedDescription = description ?? site.defaultDescription;
  const resolvedImages = (images?.length ? images : site.defaultImages)?.map((image) => {
    return {
      ...image,
      url: resolveRelativePathToAbsoluteUrl(image.url, { basePath: site.basePath, baseUrl: site.baseUrl })
    };
  });
  const resolvedTitle = title ?? site.defaultTitle;
  const formattedTitle = formatTanStackStartTitle({
    site,
    title: resolvedTitle
  });
  const links = alternates
    ? generateTanStackStartAlternateLinks({
        ...alternates,
        basePath: site.basePath,
        baseUrl: site.baseUrl
      })
    : undefined;
  const canonicalUrl = links?.find((link) => link.rel === "canonical")?.href;
  if (markdownAlternate && canonicalUrl) {
    const markdownUrl = new URL(canonicalUrl);
    markdownUrl.pathname = getMarkdownPath(markdownUrl.pathname, alternates?.canonicalPath === "/");
    links?.push({ rel: "alternate", type: "text/markdown", href: markdownUrl.href });
  }
  const robotsContent = robots ? formatTanStackStartRobotsContent(robots) : undefined;
  const primaryImage = resolvedImages?.[0];

  const meta: TanStackStartSeoMetaTag[] = [
    includeDocumentMeta
      ? {
          charSet: "utf-8"
        }
      : undefined,
    includeDocumentMeta
      ? {
          content: "width=device-width, initial-scale=1",
          name: "viewport"
        }
      : undefined,
    includeDocumentMeta && site.applicationName
      ? {
          content: site.applicationName,
          name: "application-name"
        }
      : undefined,
    includeDocumentMeta
      ? {
          content: "on",
          httpEquiv: "x-dns-prefetch-control"
        }
      : undefined,
    {
      title: formattedTitle
    },
    resolvedDescription
      ? {
          content: resolvedDescription,
          name: "description"
        }
      : undefined,
    {
      content: formattedTitle,
      property: "og:title"
    },
    resolvedDescription
      ? {
          content: resolvedDescription,
          property: "og:description"
        }
      : undefined,
    site.siteName
      ? {
          content: site.siteName,
          property: "og:site_name"
        }
      : undefined,
    alternates?.locale
      ? {
          content: alternates.locale,
          property: "og:locale"
        }
      : undefined,
    canonicalUrl
      ? {
          content: canonicalUrl,
          property: "og:url"
        }
      : undefined,
    {
      content: openGraphType,
      property: "og:type"
    },
    ...buildOpenGraphImageMeta(resolvedImages),
    {
      content: site.defaultTwitterCard ?? "summary_large_image",
      name: "twitter:card"
    },
    {
      content: formattedTitle,
      name: "twitter:title"
    },
    resolvedDescription
      ? {
          content: resolvedDescription,
          name: "twitter:description"
        }
      : undefined,
    primaryImage
      ? {
          content: primaryImage.url,
          name: "twitter:image"
        }
      : undefined,
    primaryImage?.alt
      ? {
          content: primaryImage.alt,
          name: "twitter:image:alt"
        }
      : undefined,
    site.twitterSite
      ? {
          content: site.twitterSite,
          name: "twitter:site"
        }
      : undefined,
    site.twitterCreator
      ? {
          content: site.twitterCreator,
          name: "twitter:creator"
        }
      : undefined,
    robotsContent
      ? {
          content: robotsContent,
          name: "robots"
        }
      : undefined,
    robotsContent
      ? {
          content: robotsContent,
          name: "googlebot"
        }
      : undefined
  ].filter(isDefined);

  const structuredData = jsonLd?.filter(isDefined);
  return {
    links,
    meta,
    scripts: structuredData?.length
      ? [...(scripts?.filter(isDefined) ?? []), ...structuredData.map(createJsonLdScript)]
      : scripts?.filter(isDefined)
  };
}
