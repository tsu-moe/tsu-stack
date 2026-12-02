/** Derives the direct Markdown URL path. Set `index` for localized or mounted homepage paths. */
export function getMarkdownPath(pathname: string, index = pathname === "/"): string {
  return pathname.replace(/\/+$/, "") + (index ? "/index.md" : ".md");
}
