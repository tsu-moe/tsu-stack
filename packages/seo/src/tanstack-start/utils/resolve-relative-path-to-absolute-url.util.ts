/**
 * Resolves a route or asset URL for metadata. With `basePath`, local paths
 * resolve under the deployment mount. Absolute URLs retain their destination,
 * and protocol-relative URLs inherit the base URL's protocol.
 *
 * @example
 * ```ts
 * resolveRelativePathToAbsoluteUrl("/og/guides.png", {
 *   baseUrl: "https://example.com",
 *   basePath: "/web"
 * });
 * // "https://example.com/web/og/guides.png"
 * ```
 */
export function resolveRelativePathToAbsoluteUrl(
  path: string | URL,
  { basePath, baseUrl }: { basePath?: string; baseUrl: string | URL }
): string {
  if (!basePath || typeof path !== "string" || path.startsWith("//")) return new URL(path, baseUrl).toString();

  const deploymentUrl = new URL("/", baseUrl);
  deploymentUrl.pathname = `${basePath.replace(/\/+$/, "")}/`;
  return new URL(path.startsWith("/") ? `.${path}` : path, deploymentUrl).toString();
}
