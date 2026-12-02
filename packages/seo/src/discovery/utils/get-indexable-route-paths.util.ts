/** Excludes non-page paths and route groups the app marks as private. */
export function getIndexableRoutePaths(
  routes: ReadonlyArray<{ id: string; path: string }>,
  excludedGroups: readonly string[] = []
): string[] {
  return routes
    .filter(({ id, path }) => !/[._$:]/.test(path) && !excludedGroups.some((group) => id.includes(`/${group}/`)))
    .map(({ path }) => path);
}
