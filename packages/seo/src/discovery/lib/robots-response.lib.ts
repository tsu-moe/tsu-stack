import { type ContentSignals } from "#@/discovery/types/content-signals.type";

export function createRobotsResponse({
  contentSignals,
  sitemapUrl
}: {
  contentSignals?: ContentSignals;
  sitemapUrl: string;
}) {
  const lines = ["User-agent: *", "Allow: /"];
  if (contentSignals) {
    const { "ai-train": training, search, "ai-input": answers } = contentSignals;
    lines.push(`Content-Signal: ai-train=${training}, search=${search}, ai-input=${answers}`);
  }
  lines.push("", `Sitemap: ${sitemapUrl}`, "");
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
