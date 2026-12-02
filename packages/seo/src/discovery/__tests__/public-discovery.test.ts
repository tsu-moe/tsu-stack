import { expect, expectTypeOf, it } from "vite-plus/test";

import {
  createPageRepresentationHandler,
  createRobotsResponse,
  createSitemapResponse,
  getIndexableSitemapEntries,
  getNegotiatedPagePaths,
  markdownHeading,
  sitemapDate,
  type SitemapDate
} from "#@/discovery/index";
import { createLlmsTextResponse, createMarkdownPageRenderer } from "#@/discovery/markdown/index";

it("serves registered pages in both formats across a locale and mount", async () => {
  const handler = createPageRepresentationHandler({
    basePath: "/web/",
    baseLocale: "en",
    locales: ["en", "de"],
    pages: {
      "/": createMarkdownPageRenderer((locale) => [markdownHeading(1, `Home ${locale}`)]),
      "/resources": createMarkdownPageRenderer(async (locale) => [markdownHeading(1, `Resources ${locale}`)])
    }
  });
  const serveApp = async () => new Response("app response");
  const assets = { fetch: async () => new Response("prerendered HTML", { headers: { Vary: "Accept-Encoding" } }) };
  const url = "https://example.test/web/de/resources";
  const headers = { Accept: "text/markdown" };

  const markdown = await handler(new Request(url, { headers }), serveApp, assets);
  const body = await markdown.text();
  expect(markdown.headers.get("Content-Language")).toBe("de");
  expect(markdown.headers.get("Content-Type")).toContain("text/markdown");
  expect(markdown.headers.get("Vary")).toBe("Accept");
  expect(body).toMatch(/^# \S/);
  expect(await (await handler(new Request(`${url}.md`), serveApp)).text()).toBe(body);

  const html = await handler(new Request(url), serveApp, assets);
  expect(html.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  expect(await html.text()).toBe("prerendered HTML");
  expect(await (await handler(new Request(url, { method: "HEAD", headers }), serveApp)).text()).toBe("");
  expect(
    await (await handler(new Request("https://example.test/web/unregistered", { headers }), serveApp)).text()
  ).toBe("app response");
});

it("lists Worker-first paths only for registered HTML pages", () => {
  expect(getNegotiatedPagePaths("/web/", ["/", "/resources"], ["de"])).toEqual([
    "/web",
    "/web/",
    "/web/de",
    "/web/de/",
    "/web/resources",
    "/web/resources/",
    "/web/de/resources",
    "/web/de/resources/"
  ]);
});

it("derives direct Markdown URLs from the registered page rather than a reserved request name", async () => {
  const config = { baseLocale: "en", locales: ["en"] } as const;
  const render = () => "Markdown for the registered page";
  const handler = createPageRepresentationHandler({ ...config, pages: { "/index": render } });
  const response = await handler(new Request("https://example.test/index.md"), async () => new Response("Fallback"));

  expect(response.headers.get("Content-Type")).toContain("text/markdown");
  expect(await response.text()).toBe(render());
  expect(() => createPageRepresentationHandler({ ...config, pages: { "/": render, "/index": render } })).toThrow(
    "Conflicting page representations"
  );
});

it("publishes opted-in routes with shared, localized, or unknown dates", () => {
  const sharedDate = sitemapDate("2024-02-29");
  const revisedDate = sitemapDate("2024-03-15");
  const localized = { en: sharedDate, de: revisedDate };
  const entries = getIndexableSitemapEntries<"en" | "de">(
    [
      { id: "/guide", path: "/guide", locale: "en", staticData: { sitemap: { lastModified: localized } } },
      { id: "/guide", path: "/de/guide", locale: "de", staticData: { sitemap: { lastModified: localized } } },
      { id: "/faq", path: "/de/faq", locale: "de", staticData: { sitemap: { lastModified: sharedDate } } },
      { id: "/about", path: "/about", locale: "en", staticData: { sitemap: {} } },
      { id: "/archive", path: "/archive", locale: "en" },
      { id: "/(auth)/profile", path: "/profile", locale: "en", staticData: { sitemap: {} } },
      { id: "/resource/$id", path: "/resource/$id", locale: "en", staticData: { sitemap: {} } }
    ],
    ["(auth)"]
  );
  expect(entries).toEqual([
    { path: "/guide", lastModified: sharedDate },
    { path: "/de/guide", lastModified: revisedDate },
    { path: "/de/faq", lastModified: sharedDate },
    { path: "/about", lastModified: undefined }
  ]);
});

it("emits a deduplicated sitemap with optional dates and escaped URLs", async () => {
  const response = createSitemapResponse({
    baseUrl: "https://example.test",
    basePath: "/web/",
    entries: [
      { path: "/resources" },
      { path: "/resources/", lastModified: sitemapDate("2026-11-28") },
      { path: "/de/faq" },
      { path: "/search?first=1&second=2" }
    ]
  });
  const xml = await response.text();
  expect(response.headers.get("Content-Type")).toContain("application/xml");
  expect(xml.match(/<url>/g)).toHaveLength(3);
  expect(xml).toContain("<loc>https://example.test/web/de/faq</loc>");
  expect(xml).toContain("first=1&amp;second=2</loc>");
  expect(xml.match(/<lastmod>[^<]+<\/lastmod>/g)).toEqual(["<lastmod>2026-11-28</lastmod>"]);
});

it("validates actual calendar dates without requiring a time zone", () => {
  expectTypeOf<"2024-13-01">().not.toExtend<Parameters<typeof sitemapDate>[0]>();
  expectTypeOf<"2024-02-00">().not.toExtend<Parameters<typeof sitemapDate>[0]>();
  expectTypeOf<"2024-02-29">().not.toExtend<SitemapDate>();
  expect(sitemapDate("2024-02-29")).toBe("2024-02-29");
  expect(() => sitemapDate("2023-02-29")).toThrow(RangeError);
  expect(() => sitemapDate("2024-04-31")).toThrow(RangeError);
  expect(() => sitemapDate("202-01-01")).toThrow(RangeError);
});

it("publishes crawler preferences only when provided", async () => {
  const sitemapUrl = "https://example.test/web/sitemap.xml";
  expect(await createRobotsResponse({ sitemapUrl }).text()).not.toContain("Content-Signal:");
  const response = createRobotsResponse({
    sitemapUrl,
    contentSignals: { search: "yes", "ai-input": "no", "ai-train": "no" }
  });
  expect(await response.text()).toContain("Content-Signal: ai-train=no, search=yes, ai-input=no");
});

it("creates an agent index with a summary, usage, and resource links", async () => {
  const response = createLlmsTextResponse({
    title: "Example project",
    summary: "A project overview",
    usage: { heading: "Usage", text: "Use this project for examples." },
    resources: { heading: "Resources", links: [{ title: "Example", url: "https://example.test/readme.md" }] }
  });
  expect(response.headers.get("Content-Type")).toContain("text/plain");
  const body = await response.text();
  expect(body).toMatch(/^# \S[^\n]*\n\n> \S/);
  expect(body.match(/^## \S/gm)).toHaveLength(2);
  expect(body).toContain("](https://example.test/readme.md)");
});
