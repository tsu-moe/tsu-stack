import { type TanStackStartSeoSite } from "#@/tanstack-start/types/seo.type";

/**
 * Applies the site's title template to a page title before building document
 * and social metadata. Replaces the first `%s` placeholder, appends a template
 * that has no placeholder, or returns the title when there is no template.
 *
 * @example
 * ```ts
 * formatTanStackStartTitle({
 *   title: "Guides",
 *   site: { baseUrl: "https://example.com", defaultTitle: "Example", titleTemplate: "%s | Example" }
 * });
 * // "Guides | Example"
 * ```
 */
export function formatTanStackStartTitle({ site, title }: { site: TanStackStartSeoSite; title: string }): string {
  if (!site.titleTemplate) {
    return title;
  }

  return site.titleTemplate.includes("%s") ? site.titleTemplate.replace("%s", title) : `${title} ${site.titleTemplate}`;
}
