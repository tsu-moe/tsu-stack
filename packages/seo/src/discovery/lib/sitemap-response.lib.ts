import { type SitemapDate, type SitemapEntry } from "#@/discovery/types/sitemap.type";
import { resolveRelativePathToAbsoluteUrl } from "#@/shared/utils/resolve-relative-path-to-absolute-url.util";

type SitemapOptions = {
  baseUrl: string;
  basePath?: string;
  entries: readonly SitemapEntry[];
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

/** Entry paths are mount-relative and include locale prefixes where applicable. */
export function createSitemapResponse({ baseUrl, basePath, entries, changeFrequency, priority }: SitemapOptions) {
  const locations = new Map<string, SitemapDate | undefined>();
  for (const { path, lastModified } of entries) {
    const url = new URL(resolveRelativePathToAbsoluteUrl(path, { baseUrl, basePath }));
    url.pathname = url.pathname.replace(/\/{2,}/g, "/").replace(/\/$/, "");
    const location = url.href.replace(/\/$/, "");
    if (!locations.get(location)) locations.set(location, lastModified);
  }
  const urls = Array.from(locations, ([location, date]) =>
    [
      "  <url>",
      `    <loc>${escapeXml(location)}</loc>`,
      ...(date ? [`    <lastmod>${escapeXml(date)}</lastmod>`] : []),
      ...(changeFrequency ? [`    <changefreq>${changeFrequency}</changefreq>`] : []),
      ...(priority !== undefined ? [`    <priority>${priority}</priority>`] : []),
      "  </url>"
    ].join("\n")
  );
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      "</urlset>"
    ].join("\n"),
    { headers: { "Content-Type": "application/xml; charset=utf-8" } }
  );
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
