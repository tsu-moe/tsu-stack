import { type TanStackStartSeoRobots } from "#@/tanstack-start/types/seo.type";
import { isDefined } from "#@/tanstack-start/utils/is-defined.util";

/**
 * Serializes route crawler directives for robots and googlebot meta tags.
 * Indexing and link following are enabled by default. Use explicit restrictions
 * for routes such as account pages or internal search results.
 *
 * @example
 * ```ts
 * formatTanStackStartRobotsContent({ index: false, follow: false });
 * // "noindex, nofollow"
 * ```
 */
export function formatTanStackStartRobotsContent({
  follow = true,
  index = true,
  maxImagePreview,
  noarchive = false,
  noimageindex = false,
  nosnippet = false
}: TanStackStartSeoRobots): string {
  return [
    index ? "index" : "noindex",
    follow ? "follow" : "nofollow",
    noarchive ? "noarchive" : undefined,
    noimageindex ? "noimageindex" : undefined,
    nosnippet ? "nosnippet" : undefined,
    maxImagePreview ? `max-image-preview:${maxImagePreview}` : undefined
  ]
    .filter(isDefined)
    .join(", ");
}
