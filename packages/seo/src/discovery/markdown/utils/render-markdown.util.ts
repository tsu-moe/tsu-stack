import { toMarkdown } from "mdast-util-to-markdown";

type MarkdownRoot = Extract<Parameters<typeof toMarkdown>[0], { type: "root" }>;

export function renderMarkdown(children: MarkdownRoot["children"]) {
  return toMarkdown({ type: "root", children });
}

/** Wraps a page's localized blocks for registration with the request handler. */
export function createMarkdownPageRenderer<Locale extends string>(
  getBlocks: (locale: Locale) => MarkdownRoot["children"] | Promise<MarkdownRoot["children"]>
) {
  return async (locale: Locale) => renderMarkdown(await getBlocks(locale));
}
