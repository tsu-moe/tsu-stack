import { readdir } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";

import { scaffoldCommand } from "@/pages/home/config/setup-steps.config";

import { projectIdentity, siteDiscoveryPaths } from "@/config/app.config";

test.describe("public HTML without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("serves homepage content and discovery metadata", async ({ page, baseURL }) => {
    const response = await page.goto("./");
    expect(response?.ok()).toBe(true);
    expect(response?.headers()["content-type"]).toContain("text/html");

    const main = page.getByRole("main");
    await expect(main).toContainText(/\S/);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(/\S/);

    const levels = await main
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll((headings) => headings.map((heading) => Number(heading.tagName[1])));
    expect(levels[0]).toBe(1);
    expect(levels.every((level, index) => index === 0 || level <= levels[index - 1]! + 1)).toBe(true);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const siteUrl = new URL(baseURL!);
    const canonicalUrl = new URL(canonical!);
    expect(canonicalUrl.origin).toBe(siteUrl.origin);
    expect(canonicalUrl.pathname.replace(/\/$/, "")).toBe(siteUrl.pathname.replace(/\/$/, ""));
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /^https?:\/\//);
    await expect(page.locator('meta[property="og:type"]').first()).toHaveAttribute("content", /\S/);
  });

  test("publishes the project docs, CLI reference, and first-run command in the homepage HTML", async ({ page }) => {
    await page.goto("./");
    const main = page.getByRole("main");
    if (projectIdentity.documentationUrl) {
      await expect(main.getByRole("link", { name: "Read the Documentation", exact: true }).first()).toHaveAttribute(
        "href",
        projectIdentity.documentationUrl
      );
    }
    if (projectIdentity.cliReferenceUrl) {
      await expect(main.getByRole("link", { name: "CLI reference", exact: true })).toHaveAttribute(
        "href",
        projectIdentity.cliReferenceUrl
      );
    }
    await expect(main.locator('[data-slot="setup-terminal-line"] code').first()).toHaveText(scaffoldCommand);
    await expect(main.locator("#faq")).toContainText(scaffoldCommand);
  });

  test("serves one copy of each homepage marquee without JavaScript", async ({ page }) => {
    const response = await page.goto("./");
    expect(response?.ok()).toBe(true);
    await expect(page.locator("#stack ul > li").first()).toBeAttached();
    await expect(page.locator("#testimonials blockquote").first()).toBeAttached();
    const marquees = page.locator('#stack [data-slot="marquee"], #testimonials [data-slot="marquee"]');
    for (const marquee of await marquees.all()) {
      await expect(marquee.locator('[data-slot="marquee-group"]')).toHaveCount(1);
      await expect(marquee.locator('[data-copy="true"]')).toHaveCount(0);
    }
  });

  test("serves the privacy policy as HTML", async ({ page }) => {
    const response = await page.goto("./privacy-policy");
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("main")).toContainText(/\S/);
    if (!projectIdentity.supportEmail) await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
    if (!projectIdentity.publishedLegalPages) {
      await expect(page.getByRole("main").getByRole("note")).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /\bnoindex\b/);
    }
  });

  test("publishes structured site identity and the homepage FAQ in the HTML", async ({ page, baseURL }) => {
    const response = await page.goto("./");
    expect(response?.ok()).toBe(true);
    const name = await page.locator('meta[name="application-name"]').getAttribute("content");
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const structuredData = scripts.map((script) => JSON.parse(script));
    const identity = structuredData.find((entry) => entry["@type"] === "WebSite");
    const description = (await page.locator("main h1 + p").textContent())?.trim();
    expect(name).toMatch(/\S/);
    expect(identity).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name,
      description: expect.stringMatching(/\S/)
    });
    expect(identity.description).toBe(description);
    expect(new URL(identity.url).href.replace(/\/$/, "")).toBe(new URL(baseURL!).href.replace(/\/$/, ""));
    const publisher = projectIdentity.publisher;
    if (publisher) {
      expect(structuredData.find((entry) => entry["@id"] === identity.publisher?.["@id"])).toMatchObject({
        "@type": publisher.type,
        name: publisher.name
      });
    } else {
      expect(identity).not.toHaveProperty("publisher");
    }
    const faqs = await page.locator("#faq details").evaluateAll((items) =>
      items.map((item) => {
        return {
          question: item.querySelector("summary")?.textContent?.trim(),
          answer: item.querySelector("p")?.textContent?.trim()
        };
      })
    );
    expect(faqs.length).toBeGreaterThan(0);
    for (const { question, answer } of faqs) {
      expect(question).toMatch(/\S/);
      expect(answer).toMatch(/\S/);
    }
    expect(structuredData.find((entry) => entry["@type"] === "FAQPage")).toMatchObject({
      "@context": "https://schema.org",
      mainEntity: faqs.map(({ question, answer }) => {
        return {
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer }
        };
      })
    });
  });
});

test("hydrates the homepage marquees and respects reduced motion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");

  const marquees = page.locator('#stack [data-slot="marquee"], #testimonials [data-slot="marquee"]');
  await expect(marquees.first()).toBeAttached();
  const rows = await marquees.all();
  for (const marquee of rows) {
    await marquee.scrollIntoViewIfNeeded();
    await expect(marquee).toHaveAttribute("data-animating", "true");
    const direction = await marquee.getAttribute("data-direction");
    await expect(marquee.locator('[data-slot="marquee-track"]')).toHaveCSS("animation-name", `tw-marquee-${direction}`);
    await expect(marquee.locator('[data-copy="true"][aria-hidden="true"][inert]').first()).toBeAttached();
    await expect(marquee.locator('[data-copy="true"]:not([aria-hidden="true"][inert])')).toHaveCount(0);
  }

  const last = marquees.last();
  await last.hover();
  await expect(last.locator('[data-slot="marquee-track"]')).toHaveCSS("animation-play-state", "paused");

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const marquee of rows) {
    await expect(marquee).toHaveAttribute("data-animating", "false");
    await expect(marquee.locator('[data-slot="marquee-group"]')).toHaveCount(1);
    await expect(marquee.locator('[data-slot="marquee-track"]')).toHaveCSS("animation-name", "none");
  }
  expect(errors).toEqual([]);
});

test("publishes a sitemap discoverable through robots.txt", async ({ page, request, baseURL }) => {
  const robots = await request.get("./robots.txt");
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
  const sitemap = new URL("./sitemap.xml", baseURL);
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
        return [];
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
  expect(entries.length).toBeGreaterThan(0);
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
    await page.goto(url.href);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", url.href);
  }
});

test("negotiates homepage HTML and Markdown at the same URL", async ({ request }) => {
  const markdown = await request.get("./", { headers: { Accept: "text/markdown" } });
  await expect(markdown).toBeOK();
  expect(markdown.headers()["content-type"]).toMatch(/^text\/markdown\b/);
  expect(markdown.headers()["vary"]).toMatch(/\bAccept\b/i);
  const body = await markdown.text();
  expect(body).toMatch(/^# \S/m);
  expect(body).toMatch(/^[^#\s].{1,}/m);
  expect(body).toContain(`\n${scaffoldCommand}\n`);
  if (projectIdentity.documentationUrl) {
    expect(body).toContain(`[Read the Documentation](${projectIdentity.documentationUrl})`);
  }
  if (projectIdentity.cliReferenceUrl) expect(body).toContain(`[CLI reference](${projectIdentity.cliReferenceUrl})`);

  const html = await request.get("./", { headers: { Accept: "text/html" } });
  await expect(html).toBeOK();
  expect(html.headers()["content-type"]).toMatch(/^text\/html\b/);
  expect(html.headers()["vary"]).toMatch(/\bAccept\b/i);

  const direct = await request.get("./index.md");
  await expect(direct).toBeOK();
  expect(direct.headers()["content-type"]).toMatch(/^text\/markdown\b/);
  expect(await direct.text()).toBe(body);

  const head = await request.head("./", { headers: { Accept: "text/markdown" } });
  await expect(head).toBeOK();
  expect(head.headers()["content-type"]).toMatch(/^text\/markdown\b/);
  expect(head.headers()["vary"]).toMatch(/\bAccept\b/i);
  expect(await head.body()).toHaveLength(0);
});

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
  const home = new URL("./", baseURL);
  expect(urls.some((url) => url.href.replace(/\/$/, "") === home.href.replace(/\/$/, ""))).toBe(true);
  await Promise.all(urls.map(async (url) => expect(await request.get(url.href)).toBeOK()));

  const head = await request.head(missing, { headers });
  expect(head.status()).toBe(404);
  expect(head.headers()["content-type"]).toBe(markdown.headers()["content-type"]);
  expect(head.headers()["vary"]).toBe(markdown.headers()["vary"]);
  expect(await head.body()).toHaveLength(0);
});

test("advertises an agent index with usable public links", async ({ page, request, baseURL }) => {
  await page.goto("./");
  const indexUrl = new URL("llms.txt", baseURL).href;
  const markdownUrl = new URL("index.md", baseURL).href;
  await expect(page.locator('link[rel="describedby"][type="text/plain"]')).toHaveAttribute("href", indexUrl);
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", markdownUrl);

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
  expect(locations).toContain(markdownUrl);
  expect(locations).toContain(new URL("sitemap.xml", baseURL).href);
  const privacyUrl = new URL("privacy-policy", baseURL).href;
  if (projectIdentity.publishedLegalPages) expect(locations).toContain(privacyUrl);
  else expect(locations).not.toContain(privacyUrl);
  if (projectIdentity.documentationUrl) expect(body).toContain(`[Documentation](${projectIdentity.documentationUrl})`);
  if (projectIdentity.cliReferenceUrl) expect(body).toContain(`[CLI reference](${projectIdentity.cliReferenceUrl})`);
  if (projectIdentity.repositoryUrl) expect(locations).toContain(new URL(projectIdentity.repositoryUrl).href);
  expect(new Set(locations).size).toBe(locations.length);
  for (const link of links.filter((candidate) => candidate.origin === new URL(indexUrl).origin)) {
    await expect(await request.get(link.href)).toBeOK();
  }
});

test("serves and advertises OpenAPI only when the fixture enables it", async ({ page, request }) => {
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

  await page.goto("./");
  const docsLinks = page.locator(`a[href="${docsUrl}"]`);
  const index = await request.get("./llms.txt");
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
        "/health/ready": { get: { operationId: "health.ready" } },
        "/private/data": { get: { operationId: "private.data", security: [{ authCookie: [] }] } }
      }
    });
    expect(await legacy.json()).toEqual(document);
    await expect(docsLinks.first()).toBeAttached();
    expect(indexText).toContain(`[OpenAPI](${specUrl})`);
  } else {
    await expect(docsLinks).toHaveCount(0);
    expect(indexText).not.toContain(specUrl);
  }
});

test("honors format preferences and refusals", async ({ request }) => {
  const cases = [
    { accept: "*/*", mediaType: "text/html" },
    { accept: "text/html;q=0.9, text/markdown;q=0.2", mediaType: "text/html" },
    { accept: "text/markdown;q=0, */*;q=1", mediaType: "text/html" },
    { accept: "text/html;q=0, */*;q=1", mediaType: "text/markdown" },
    { accept: "text/html, text/markdown", mediaType: "text/markdown" },
    { accept: 'text/markdown; charset="UTF-8"', mediaType: "text/markdown" }
  ];
  for (const { accept, mediaType } of cases) {
    const response = await request.get("./", { headers: { Accept: accept } });
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]?.split(";")[0]).toBe(mediaType);
  }

  const refused = await request.get("./", { headers: { Accept: "text/html;q=0, text/markdown;q=0" } });
  expect(refused.status()).toBe(406);
  expect(refused.headers()["vary"]).toMatch(/\bAccept\b/i);
});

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
