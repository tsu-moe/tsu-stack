import {
  type TanStackStartSeoAlternates,
  type TanStackStartSeoLinkTag,
  type TanStackStartSeoSite
} from "#@/tanstack-start/types/seo.type";
import { getLocalizedCanonicalPath } from "#@/tanstack-start/utils/get-localized-canonical-path.util";
import { resolveRelativePathToAbsoluteUrl } from "#@/tanstack-start/utils/resolve-relative-path-to-absolute-url.util";

/**
 * Builds the route's canonical link and an alternate link for each supplied
 * locale. With a locale list and a base locale, it also emits `x-default`.
 * Use when each available translation shares the same route path. Supply the
 * available locale variants, and pass the deployment mount as `basePath`.
 *
 * @example
 * ```ts
 * generateTanStackStartAlternateLinks({
 *   baseUrl: "https://example.com",
 *   basePath: "/web",
 *   canonicalPath: "/guides",
 *   baseLocale: "en",
 *   locale: "de",
 *   locales: ["en", "de"]
 * });
 * // The canonical URL is https://example.com/web/de/guides.
 * ```
 */
export function generateTanStackStartAlternateLinks({
  baseLocale,
  basePath = "",
  baseUrl,
  canonicalPath,
  locale,
  locales
}: TanStackStartSeoAlternates & Pick<TanStackStartSeoSite, "basePath" | "baseUrl">): TanStackStartSeoLinkTag[] {
  const routeBaseUrl = new URL("/", baseUrl);
  routeBaseUrl.pathname = `${basePath.replace(/\/+$/, "")}/`;

  const hrefForLocale = (locale?: string) =>
    resolveRelativePathToAbsoluteUrl(`.${getLocalizedCanonicalPath({ baseLocale, canonicalPath, locale })}`, {
      baseUrl: routeBaseUrl
    });

  const links: TanStackStartSeoLinkTag[] = [
    {
      href: hrefForLocale(locale),
      rel: "canonical"
    }
  ];

  if (!locales?.length) {
    return links;
  }

  for (const currentLocale of locales) {
    links.push({
      href: hrefForLocale(currentLocale),
      hrefLang: currentLocale,
      rel: "alternate"
    });
  }

  if (baseLocale) {
    links.push({
      href: hrefForLocale(baseLocale),
      hrefLang: "x-default",
      rel: "alternate"
    });
  }

  return links;
}
