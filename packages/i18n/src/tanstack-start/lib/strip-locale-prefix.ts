import { locales } from "#@/paraglide/runtime";

/** Removes leading `{-$locale}` markers and repeated configured locale segments from a pathname. */
export function stripLocalePrefix(path: string): string {
  if (!path || path === "/") {
    return path;
  }

  let cleanPath = path;

  while (cleanPath.startsWith("/{-$locale}")) {
    cleanPath = cleanPath.replace("/{-$locale}", "") || "/";
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (const locale of locales) {
      const localePrefix = `/${locale}`;
      if (cleanPath === localePrefix) {
        return "/";
      }
      if (cleanPath.startsWith(`${localePrefix}/`)) {
        cleanPath = cleanPath.slice(localePrefix.length);
        changed = true;
        break;
      }
    }
  }

  return cleanPath;
}
