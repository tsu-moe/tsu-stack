import { LEADING_SLASH_REGEX, TRAILING_SLASH_REGEX } from "#@/tanstack-start/constants/canonical-path.constant";

export function normalizeCanonicalPath(path: `/${string}`): `/${string}` {
  if (path === "/") {
    return path;
  }

  const normalizedPath = `/${path.replace(LEADING_SLASH_REGEX, "").replace(TRAILING_SLASH_REGEX, "")}`;
  return normalizedPath as `/${string}`;
}
