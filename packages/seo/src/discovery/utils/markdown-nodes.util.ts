type MarkdownInline = string | ReturnType<typeof markdownLink>;

export function markdownHeading(depth: 1 | 2 | 3 | 4 | 5 | 6, value: string) {
  return { type: "heading" as const, depth, children: [textNode(value)] };
}

export function markdownParagraph(...children: MarkdownInline[]) {
  return {
    type: "paragraph" as const,
    children: children.map((child) => (typeof child === "string" ? textNode(child) : child))
  };
}

export function markdownLink(title: string, url: string) {
  return { type: "link" as const, url, children: [textNode(title)] };
}

export function markdownCode(value: string, lang?: string) {
  return { type: "code" as const, lang, value };
}

function textNode(value: string) {
  return { type: "text" as const, value };
}
