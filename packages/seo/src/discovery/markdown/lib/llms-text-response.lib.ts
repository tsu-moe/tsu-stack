import { renderMarkdown } from "#@/discovery/markdown/utils/render-markdown.util";
import { markdownHeading, markdownLink, markdownParagraph } from "#@/discovery/utils/markdown-nodes.util";

type LlmsTextOptions = {
  title: string;
  summary: string;
  usage: { heading: string; text: string };
  resources: { heading: string; links: ReadonlyArray<{ title: string; url: string }> };
};

export function createLlmsTextResponse({ title, summary, usage, resources }: LlmsTextOptions) {
  const body = renderMarkdown([
    markdownHeading(1, title),
    { type: "blockquote", children: [markdownParagraph(summary)] },
    markdownHeading(2, usage.heading),
    markdownParagraph(usage.text),
    markdownHeading(2, resources.heading),
    {
      type: "list",
      ordered: false,
      children: resources.links.map((link) => {
        return {
          type: "listItem",
          children: [markdownParagraph(markdownLink(link.title, link.url))]
        };
      })
    }
  ]);
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
