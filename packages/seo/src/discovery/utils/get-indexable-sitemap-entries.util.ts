import { type SitemapEntry, type SitemapRouteData } from "#@/discovery/types/sitemap.type";

/** Lists opted-in public routes and applies a shared date or the date for each emitted locale. */
export function getIndexableSitemapEntries<Locale extends string>(
  routes: ReadonlyArray<{
    id: string;
    path: string;
    locale: Locale;
    staticData?: { sitemap?: SitemapRouteData<Locale> };
  }>,
  excludedGroups: readonly string[] = []
): SitemapEntry[] {
  return routes.flatMap(({ id, path, locale, staticData }) => {
    const sitemap = staticData?.sitemap;
    if (!sitemap || /[$:]/.test(path) || excludedGroups.some((group) => id.includes(`/${group}/`))) {
      return [];
    }
    const { lastModified } = sitemap;
    return [{ path, lastModified: typeof lastModified === "string" ? lastModified : lastModified?.[locale] }];
  });
}
