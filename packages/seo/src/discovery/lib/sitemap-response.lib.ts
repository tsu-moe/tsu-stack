import { resolveRelativePathToAbsoluteUrl } from "#@/shared/utils/resolve-relative-path-to-absolute-url.util";

type SitemapOptions = {
  baseUrl: string;
  basePath?: string;
  paths: readonly string[];
  lastModified?: Readonly<Record<string, string | undefined>>;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

/** Paths and modification dates are mount-relative, with locale prefixes where applicable. */
export function createSitemapResponse({
  baseUrl,
  basePath,
  paths,
  lastModified,
  changeFrequency,
  priority
}: SitemapOptions) {
  const entries = new Map<string, string | undefined>();
  for (const path of paths) {
    const url = new URL(resolveRelativePathToAbsoluteUrl(path, { baseUrl, basePath }));
    url.pathname = url.pathname.replace(/\/{2,}/g, "/").replace(/\/$/, "");
    const location = url.href.replace(/\/$/, "");
    if (!entries.has(location)) entries.set(location, lastModified?.[path]);
  }
  const urls = Array.from(entries, ([location, date]) =>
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
