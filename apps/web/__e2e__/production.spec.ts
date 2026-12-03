import { readdir } from "node:fs/promises";

import { expect, type Page, test } from "@playwright/test";

import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";
import { getMarkdownPath } from "@tsu-stack/seo/discovery";

import { projectIdentity, publicMarkdownPaths, siteDiscoveryPaths } from "@/config/app.config";

function readHtmlLink(page: Page, html: string, selector: string) {
  return page.evaluate(
    ({ html, selector }) =>
      new DOMParser().parseFromString(html, "text/html").querySelector(selector)?.getAttribute("href"),
    { html, selector }
  );
}

test("publishes a sitemap discoverable through robots.txt", async ({ page, request, baseURL }) => {
  const robots = await request.get(`.${siteDiscoveryPaths.robots}`);
  await expect(robots).toBeOK();
  expect(robots.headers()["content-type"]).toContain("text/plain");
  const robotsText = await robots.text();
  expect(robotsText).toMatch(/^User-agent:[ \t]*\S/im);
  const signals = Array.from(robotsText.matchAll(/^Content-Signal:[ \t]*(.+)$/gim), (entry) => entry[1]!);
  if (projectIdentity.contentSignals) {
    expect(signals).toHaveLength(1);
    const declarations = signals[0]!.split(",").map((declaration) => declaration.trim());
    expect(declarations).toHaveLength(3);
    expect(declarations).toEqual(
      expect.arrayContaining(
        ["ai-train", "search", "ai-input"].map((name) => expect.stringMatching(new RegExp(`^${name}=(yes|no)$`)))
      )
    );
  }
  const sitemap = new URL(`.${siteDiscoveryPaths.sitemap}`, baseURL);
  const sitemapReferences = Array.from(robotsText.matchAll(/^Sitemap:[ \t]*(\S+)/gim), (entry) => entry[1]);
  expect(sitemapReferences).toContain(sitemap.href);

  const response = await request.get(sitemap.href);
  await expect(response).toBeOK();
  expect(response.headers()["content-type"]).toContain("application/xml");
  const entries = await page.evaluate(
    (source) => {
      const document = new DOMParser().parseFromString(source, "application/xml");
      const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
      if (document.documentElement.localName !== "urlset" || document.documentElement.namespaceURI !== namespace) {
        throw new Error("Expected a sitemap XML document.");
      }
      return Array.from(document.getElementsByTagNameNS(namespace, "url"), (entry) => {
        return {
          location: entry.getElementsByTagNameNS(namespace, "loc")[0]?.textContent,
          lastModified: entry.getElementsByTagNameNS(namespace, "lastmod")[0]?.textContent
        };
      });
    },
    await response.text()
  );
  expect(new Set(entries.map(({ location }) => location)).size).toBe(entries.length);
  const mount = new URL("./", baseURL).pathname.replace(/\/$/, "");
  for (const { location, lastModified } of entries) {
    const url = new URL(location!);
    expect(url.origin).toBe(sitemap.origin);
    expect(`${url.pathname}/`.startsWith(`${mount}/`)).toBe(true);
    if (lastModified !== undefined) {
      expect(lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(lastModified!).toISOString().slice(0, 10)).toBe(lastModified);
    }
    const html = await request.get(url.href, { headers: { Accept: "text/html" } });
    await expect(html).toBeOK();
    expect(await readHtmlLink(page, await html.text(), 'link[rel="canonical"]'), url.href).toBe(url.href);
  }
});

for (const path of Object.values(publicMarkdownPaths)) {
  test(`negotiates HTML and Markdown for ${path}`, async ({ request }) => {
    const markdown = await request.get(`.${path}`, { headers: { Accept: "text/markdown" } });
    await expect(markdown).toBeOK();
    expect(markdown.headers()["content-type"]).toMatch(/^text\/markdown\b/);
    expect(markdown.headers()["vary"]).toMatch(/\bAccept\b/i);
    const body = await markdown.text();
    expect(body).toMatch(/^# \S/m);
    expect(body).toMatch(/^[^#\s].{1,}/m);

    const html = await request.get(`.${path}`, { headers: { Accept: "text/html" } });
    await expect(html).toBeOK();
    expect(html.headers()["content-type"]).toMatch(/^text\/html\b/);
    expect(html.headers()["vary"]).toMatch(/\bAccept\b/i);

    const direct = await request.get(`.${getMarkdownPath(path)}`);
    await expect(direct).toBeOK();
    expect(direct.headers()["content-type"]).toMatch(/^text\/markdown\b/);
    expect(await direct.text()).toBe(body);

    const head = await request.head(`.${path}`, { headers: { Accept: "text/markdown" } });
    await expect(head).toBeOK();
    expect(head.headers()["content-type"]).toMatch(/^text\/markdown\b/);
    expect(head.headers()["vary"]).toMatch(/\bAccept\b/i);
    expect(await head.body()).toHaveLength(0);
  });
}

test("negotiates Markdown and HTML for missing pages", async ({ request, baseURL }) => {
  const missing = "./missing-production-smoke-page";
  const headers = { Accept: "text/markdown" };

  const html = await request.get(missing, { headers: { Accept: "text/html" } });
  expect(html.status()).toBe(404);
  expect(html.headers()["content-type"]).toMatch(/^text\/html\b/);
  expect(html.headers()["vary"]).toMatch(/(?:^|,)\s*Accept\s*(?:,|$)/i);

  const markdown = await request.get(missing, { headers });
  expect(markdown.status()).toBe(404);
  expect(markdown.headers()["content-type"]).toMatch(/^text\/markdown\b/);
  expect(markdown.headers()["vary"]).toMatch(/(?:^|,)\s*Accept\s*(?:,|$)/i);
  const body = await markdown.text();
  expect(body).toMatch(/^# \S/m);
  expect(body.split(/\r?\n\s*\r?\n/)[1]?.trim().length).toBeGreaterThanOrEqual(20);
  const urls = Array.from(body.matchAll(/\]\((https?:\/\/[^)]+)\)/g), (match) => new URL(match[1]!, baseURL));
  expect(urls.map((url) => url.href)).toEqual(
    expect.arrayContaining(
      [siteDiscoveryPaths.agentIndex, siteDiscoveryPaths.sitemap].map((path) => new URL(`.${path}`, baseURL).href)
    )
  );
  await Promise.all(urls.map(async (url) => expect(await request.get(url.href)).toBeOK()));

  const head = await request.head(missing, { headers });
  expect(head.status()).toBe(404);
  expect(head.headers()["content-type"]).toBe(markdown.headers()["content-type"]);
  expect(head.headers()["vary"]).toBe(markdown.headers()["vary"]);
  expect(await head.body()).toHaveLength(0);
});

test("advertises an agent index with usable public links", async ({ page, request, baseURL }) => {
  const entry = await request.get(process.env.PLAYWRIGHT_ENTRY_PATH ?? "./", { headers: { Accept: "text/html" } });
  await expect(entry).toBeOK();
  const indexUrl = new URL(`.${siteDiscoveryPaths.agentIndex}`, baseURL).href;
  expect(await readHtmlLink(page, await entry.text(), 'link[rel="describedby"][type="text/plain"]')).toBe(indexUrl);

  const index = await request.get(indexUrl);
  await expect(index).toBeOK();
  expect(index.headers()["content-type"]).toMatch(/^text\/plain\b/);
  const body = await index.text();
  expect(body).toMatch(/^# \S[^\r\n]*\r?\n\r?\n> \S/);
  expect(body.match(/^## \S/gm)?.length).toBeGreaterThanOrEqual(2);
  const links = Array.from(
    body.matchAll(/\]\(((?:[^()\\]|\\.)*)\)/g),
    (entry) => new URL(entry[1]!.replace(/\\([()])/g, "$1"), indexUrl)
  );
  const locations = links.map((link) => link.href);
  expect(locations).toContain(new URL(`.${siteDiscoveryPaths.sitemap}`, baseURL).href);
  if (projectIdentity.documentationUrl) expect(body).toContain(`[Documentation](${projectIdentity.documentationUrl})`);
  if (projectIdentity.repositoryUrl) expect(locations).toContain(new URL(projectIdentity.repositoryUrl).href);
  expect(new Set(locations).size).toBe(locations.length);
  for (const link of links.filter((candidate) => candidate.origin === new URL(indexUrl).origin)) {
    await expect(await request.get(link.href)).toBeOK();
  }
});

test("serves and advertises OpenAPI only when the fixture enables it", async ({ request }) => {
  const api = process.env.VITE_SERVER_URL!.replace(/\/$/, "");
  const enabled = process.env.ENABLE_OPEN_API_DOCS === "true";
  const docsUrl = `${api}${apiDiscoveryPaths.reference}`;
  const specUrl = `${api}${apiDiscoveryPaths.specification}`;
  const legacyUrl = `${api}${apiDiscoveryPaths.legacySpecification}`;
  const [docs, spec, legacy] = await Promise.all(
    [docsUrl, specUrl, legacyUrl].map((url) => request.get(url, { maxRedirects: 0 }))
  );
  for (const response of [docs, spec, legacy]) {
    expect(response.status()).toBe(enabled ? 200 : 404);
  }

  const index = await request.get(`.${siteDiscoveryPaths.agentIndex}`);
  await expect(index).toBeOK();
  const indexText = await index.text();
  if (enabled) {
    expect(docs.headers()["content-type"]).toMatch(/^text\/html\b/);
    expect(spec.headers()["content-type"]).toMatch(/^application\/json\b/);
    expect(legacy.headers()["content-type"]).toMatch(/^application\/json\b/);
    const document = await spec.json();
    expect(document).toMatchObject({
      openapi: expect.stringMatching(/^3\.1\.\d+$/),
      servers: [{ url: api }],
      components: {
        securitySchemes: { authCookie: { type: "apiKey", in: "cookie", name: expect.stringMatching(/\S/) } }
      },
      paths: {
        "/health/live": { get: { operationId: "health.live" } },
        "/health/ready": { get: { operationId: "health.ready" } }
      }
    });
    expect(await legacy.json()).toEqual(document);
    expect(indexText).toContain(`[OpenAPI](${specUrl})`);
  } else {
    expect(indexText).not.toContain(specUrl);
  }
});

for (const path of Object.values(publicMarkdownPaths)) {
  test(`honors format preferences and refusals for ${path}`, async ({ request }) => {
    const cases = [
      { accept: "*/*", mediaType: "text/html" },
      { accept: "text/html;q=0.9, text/markdown;q=0.2", mediaType: "text/html" },
      { accept: "text/markdown;q=0, */*;q=1", mediaType: "text/html" },
      { accept: "text/html;q=0, */*;q=1", mediaType: "text/markdown" },
      { accept: "text/html, text/markdown", mediaType: "text/markdown" },
      { accept: 'text/markdown; charset="UTF-8"', mediaType: "text/markdown" }
    ];
    for (const { accept, mediaType } of cases) {
      const response = await request.get(`.${path}`, { headers: { Accept: accept } });
      await expect(response).toBeOK();
      expect(response.headers()["content-type"]?.split(";")[0]).toBe(mediaType);
    }

    const refused = await request.get(`.${path}`, { headers: { Accept: "text/html;q=0, text/markdown;q=0" } });
    expect(refused.status()).toBe(406);
    expect(refused.headers()["vary"]).toMatch(/\bAccept\b/i);
  });
}

test("serves API liveness under the configured server base path", async ({ request }) => {
  const server = process.env.VITE_SERVER_URL!.replace(/\/$/, "");
  const response = await request.get(`${server}/health/live`, { maxRedirects: 0 });
  await expect(response).toBeOK();
  expect(await response.json()).toMatchObject({ status: "healthy" });
});

test("includes migration files in the merged Node build", async () => {
  test.skip(process.env.PLAYWRIGHT_PRODUCTION_VARIANT !== "merged", "Only the merged Node build ships migrations.");
  const migrations = new URL("../.output/server/migrations/", import.meta.url);
  const files = await readdir(migrations, { recursive: true, withFileTypes: true });
  expect(files.filter((file) => file.isFile()).map((file) => file.name)).toContain("migration.sql");
});
