/** Includes both slash forms so prerendered documents reach the negotiator before the asset router. */
export function getNegotiatedPagePaths(basePath: string, pagePaths: readonly string[], locales: readonly string[]) {
  const mount = basePath.replace(/\/+$/, "");
  return pagePaths.flatMap((path) =>
    ["", ...locales.map((locale) => `/${locale}`)].flatMap((prefix) => {
      const localizedPath = `${mount}${prefix}${path}`.replace(/\/+$/, "");
      return localizedPath ? [localizedPath, `${localizedPath}/`] : ["/"];
    })
  );
}
