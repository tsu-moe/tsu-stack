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
  return {
    locale: locale ?? baseLocale,
    path: "/" + (locale ? rest : [first, ...rest]).join("/")
  };
}
