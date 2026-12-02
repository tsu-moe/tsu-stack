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
import { generateTanStackStartSeo } from "#@/index";

const pageConfig = { baseLocale: "und", locales: [] } as const;

it("serves registered pages in both formats under a mount path", async () => {
  const handler = createPageRepresentationHandler({
    ...pageConfig,
    basePath: "/web/",
    pages: {
      "/resources": createMarkdownPageRenderer(() => [markdownHeading(1, "Resources")])
    }
  });
  const serveApp = async () => new Response("app response");
  const assets = { fetch: async () => new Response("prerendered HTML", { headers: { Vary: "Accept-Encoding" } }) };
  const url = "https://example.test/web/resources";
  const headers = { Accept: "text/markdown" };

  const markdown = await handler(new Request(url, { headers }), serveApp, assets);
  const body = await markdown.text();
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

it("negotiates an HTML 404 for GET and HEAD inside the configured mount", async () => {
  const handler = createPageRepresentationHandler({
    ...pageConfig,
    basePath: "/web",
    pages: {},
    renderNotFound: () => "# Missing page\n\n[Agent index](/web/llms.txt)"
  });
  const serveApp = async (request: Request) =>
    request.headers.get("Accept") === "text/markdown"
      ? Response.json({ error: "HTML required" }, { status: 406 })
      : new Response("<h1>Missing page</h1>", {
          status: 404,
          headers: { "Content-Type": "text/html", Vary: "Accept-Encoding" }
        });
  const url = "https://example.test/web/missing";
  const headers = { Accept: "text/markdown" };

  const html = await handler(new Request(url, { headers: { Accept: "text/html" } }), serveApp);
  expect(html.status).toBe(404);
  expect(html.headers.get("Content-Type")).toBe("text/html");
  expect(html.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  expect(await html.text()).toContain("<h1>");

  const markdown = await handler(new Request(url, { headers }), serveApp);
  expect(markdown.status).toBe(404);
  expect(markdown.headers.get("Content-Type")).toContain("text/markdown");
  expect(markdown.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  const body = await markdown.text();
  expect(body).toMatch(/^# \S/);
  expect(body).toContain("](/web/llms.txt)");

  const head = await handler(new Request(url, { headers, method: "HEAD" }), serveApp);
  expect(head.status).toBe(markdown.status);
  expect(head.headers.get("Content-Type")).toBe(markdown.headers.get("Content-Type"));
  expect(head.headers.get("Vary")).toBe(markdown.headers.get("Vary"));
  expect(head.body).toBeNull();
});

it("keeps non-page responses and missing direct Markdown resources intact", async () => {
  const handler = createPageRepresentationHandler({
    ...pageConfig,
    basePath: "/web",
    pages: {},
    renderNotFound: () => "# Missing page"
  });
  const serveApp = async (request: Request) => {
    const { pathname } = new URL(request.url);
    if (pathname.endsWith("/api")) return Response.json({ code: "NOT_FOUND" }, { status: 404 });
    if (request.headers.get("Accept") === "text/html") {
      const exists = pathname.endsWith("/page");
      return new Response(exists ? "<h1>Existing page</h1>" : "<h1>Missing page</h1>", {
        status: exists ? 200 : 404,
        headers: { "Content-Type": "text/html" }
      });
    }
    return new Response("Original response", { status: 406 });
  };
  const markdown = { Accept: "text/markdown" };
  for (const [path, method] of [
    ["/web/page", "GET"],
    ["/web/missing.md", "GET"],
    ["/outside", "GET"],
    ["/web/missing", "POST"]
  ]) {
    const response = await handler(new Request(`https://example.test${path}`, { headers: markdown, method }), serveApp);
    expect(response.status).toBe(406);
    expect(await response.text()).toBe("Original response");
  }
  const api = await handler(new Request("https://example.test/web/api", { headers: markdown }), serveApp);
  expect(api.status).toBe(404);
  expect(await api.json()).toEqual({ code: "NOT_FOUND" });
});

it("lists Worker-first paths only for registered HTML pages", () => {
  expect(getNegotiatedPagePaths("/web/", ["/", "/resources"], [])).toEqual([
    "/web",
    "/web/",
    "/web/resources",
    "/web/resources/"
  ]);
});

it("derives direct Markdown URLs from the registered page rather than a reserved request name", async () => {
  const render = () => "Markdown for the registered page";
  const handler = createPageRepresentationHandler({ ...pageConfig, pages: { "/index": render } });
  const response = await handler(new Request("https://example.test/index.md"), async () => new Response("Fallback"));

  expect(response.headers.get("Content-Type")).toContain("text/markdown");
  expect(await response.text()).toBe(render());
  expect(() => createPageRepresentationHandler({ ...pageConfig, pages: { "/": render, "/index": render } })).toThrow(
    "Conflicting page representations"
  );
});

it("publishes opted-in static routes with optional dates", () => {
  const lastModified = sitemapDate("2024-02-29");
  const entries = getIndexableSitemapEntries(
    [
      { id: "/guide", path: "/guide", staticData: { sitemap: { lastModified } } },
      { id: "/about", path: "/about", staticData: { sitemap: {} } },
      { id: "/archive", path: "/archive" },
      { id: "/(auth)/profile", path: "/profile", staticData: { sitemap: {} } },
      { id: "/resource/$id", path: "/resource/$id", staticData: { sitemap: {} } }
    ].map((route) => {
      return { ...route, locale: pageConfig.baseLocale };
    }),
    ["(auth)"]
  );
  expect(entries).toEqual([
    { path: "/guide", lastModified },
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
      { path: "/faq" },
      { path: "/search?first=1&second=2" }
    ]
  });
  const xml = await response.text();
  expect(response.headers.get("Content-Type")).toContain("application/xml");
  expect(xml.match(/<url>/g)).toHaveLength(3);
  expect(xml).toContain("<loc>https://example.test/web/faq</loc>");
  expect(xml).toContain("first=1&amp;second=2</loc>");
  expect(xml.match(/<lastmod>[^<]+<\/lastmod>/g)).toEqual(["<lastmod>2026-11-28</lastmod>"]);
});

it.each([undefined, "/web/"])("publishes the canonical homepage URL for mount %s", async (basePath) => {
  const site = { baseUrl: "https://example.test", basePath, defaultTitle: "Example" };
  const head = generateTanStackStartSeo({ site, alternates: { canonicalPath: "/" } });
  const canonical = head.links?.find((link) => link.rel === "canonical")?.href;
  expect(canonical).toBe(basePath ? "https://example.test/web/" : "https://example.test/");

  const response = createSitemapResponse({ ...site, entries: [{ path: "/" }] });
  expect(await response.text()).toContain(`<loc>${canonical}</loc>`);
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
