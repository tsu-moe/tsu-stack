import { normalizeCanonicalPath } from "#@/tanstack-start/utils/normalize-canonical-path.util";

/**
 * Builds a normalized route pathname with a prefix for non-default locales.
 * Use it before applying the public origin and deployment mount.
 *
 * @example
 * ```ts
 * getLocalizedCanonicalPath({ canonicalPath: "/guides/", baseLocale: "en", locale: "de" });
 * // "/de/guides"
 * ```
 */
export function getLocalizedCanonicalPath({
  baseLocale,
  canonicalPath,
  locale
}: {
  baseLocale?: string;
  canonicalPath: `/${string}`;
  locale?: string;
}): `/${string}` {
  const normalizedPath = normalizeCanonicalPath(canonicalPath);

  if (!locale || locale === baseLocale) {
    return normalizedPath;
  }

  if (normalizedPath === "/") {
    return `/${locale}`;
  }

  return `/${locale}${normalizedPath}`;
}
