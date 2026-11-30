import { LEADING_SLASH_REGEX, TRAILING_SLASH_REGEX } from "#@/tanstack-start/constants/canonical-path.constant";

/**
 * Normalizes the outer slashes of a canonical pathname and preserves `/` for
 * the root. Use on route-relative pathnames before adding a locale or mount.
 *
 * @example
 * ```ts
 * normalizeCanonicalPath("//guides///");
 * // "/guides"
 * ```
 */
export function normalizeCanonicalPath(path: `/${string}`): `/${string}` {
  if (path === "/") {
    return path;
  }

  const normalizedPath = `/${path.replace(LEADING_SLASH_REGEX, "").replace(TRAILING_SLASH_REGEX, "")}`;
  return normalizedPath as `/${string}`;
}
