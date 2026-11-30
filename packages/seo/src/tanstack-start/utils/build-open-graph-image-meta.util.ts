import { type TanStackStartSeoImage, type TanStackStartSeoMetaTag } from "#@/tanstack-start/types/seo.type";
import { isDefined } from "#@/tanstack-start/utils/is-defined.util";

/**
 * Builds an Open Graph tag group for each image in the supplied order.
 * Use after resolving social image URLs. Alt text, dimensions, and MIME type
 * are emitted when supplied.
 *
 * @example
 * ```ts
 * buildOpenGraphImageMeta([
 *   { url: "https://example.com/og/guides.png", alt: "Setup guides", width: 1200, height: 630 }
 * ]);
 * ```
 */
export function buildOpenGraphImageMeta(images?: TanStackStartSeoImage[]): TanStackStartSeoMetaTag[] {
  if (!images?.length) {
    return [];
  }

  return images.flatMap((image) => {
    const { alt, height, type, url, width } = image;
    return [
      {
        content: url,
        property: "og:image"
      },
      alt
        ? {
            content: alt,
            property: "og:image:alt"
          }
        : undefined,
      width
        ? {
            content: `${width}`,
            property: "og:image:width"
          }
        : undefined,
      height
        ? {
            content: `${height}`,
            property: "og:image:height"
          }
        : undefined,
      type
        ? {
            content: type,
            property: "og:image:type"
          }
        : undefined
    ].filter(isDefined);
  });
}
