/** Resolves a path inside a mount, including a locale prefix and direct Markdown URL. */
export function getPublicPagePath<Locale extends string>(
  pathname: string,
  mount: string,
  locales: readonly Locale[],
  baseLocale: Locale
) {
  const basePath = mount.replace(/\/+$/, "");
  const path = pathname.replace(/\/+$/, "");
  if (path !== basePath && !path.startsWith(basePath + "/")) return;

  const [first, ...rest] = path.slice(basePath.length + 1).split("/");
  const locale = locales.find((item) => item === first);
  const localizedPath = "/" + (locale ? rest : [first, ...rest]).join("/");
  const direct = localizedPath.endsWith(".md");
  return {
    direct,
    locale: locale ?? baseLocale,
    path: localizedPath === "/index.md" ? "/" : direct ? localizedPath.slice(0, -3) : localizedPath
  };
}
