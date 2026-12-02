import { resolveRelativePathToAbsoluteUrl } from "#@/shared/utils/resolve-relative-path-to-absolute-url.util";

export function resolveCanonicalPageUrl(path: string, site: { basePath?: string; baseUrl: string }): string {
  const url = new URL(resolveRelativePathToAbsoluteUrl(path, site));
  const mount = (site.basePath ?? "").replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  const pathname = url.pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  url.pathname = pathname === mount ? `${mount}/` : pathname;
  return url.href;
}
