export function getMarkdownPath(pathname: string, index: boolean): string {
  return pathname.replace(/\/+$/, "") + (index ? "/index.md" : ".md");
}
