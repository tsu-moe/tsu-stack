import { expect, test } from "@playwright/test";

import { scaffoldCommand } from "@/pages/home/config/setup-steps.config";

import { projectIdentity } from "@/config/app.config";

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
    const description = await page.locator('meta[name="description"]').getAttribute("content");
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

test("publishes the starter content in Markdown and discovery", async ({ page, request, baseURL }) => {
  const markdown = await request.get("./index.md");
  await expect(markdown).toBeOK();
  const body = await markdown.text();
  expect(body).toContain(`\n${scaffoldCommand}\n`);
  if (projectIdentity.documentationUrl) {
    expect(body).toContain(`[Read the Documentation](${projectIdentity.documentationUrl})`);
  }
  if (projectIdentity.cliReferenceUrl) expect(body).toContain(`[CLI reference](${projectIdentity.cliReferenceUrl})`);

  const index = await request.get("./llms.txt");
  await expect(index).toBeOK();
  const indexBody = await index.text();
  expect(indexBody).toContain(new URL("index.md", baseURL).href);
  const privacyUrl = new URL("privacy-policy", baseURL).href;
  if (projectIdentity.publishedLegalPages) expect(indexBody).toContain(privacyUrl);
  else expect(indexBody).not.toContain(privacyUrl);
  if (projectIdentity.cliReferenceUrl) {
    expect(indexBody).toContain(`[CLI reference](${projectIdentity.cliReferenceUrl})`);
  }

  await page.goto("./");
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
    "href",
    new URL("index.md", baseURL).href
  );
  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  const sitemap = await request.get("./sitemap.xml");
  await expect(sitemap).toBeOK();
  expect(await sitemap.text()).toContain(`<loc>${canonical}</loc>`);
});

test("advertises OpenAPI and documents the sample authenticated procedure", async ({ page, request }) => {
  const api = process.env.VITE_SERVER_URL!.replace(/\/$/, "");
  const enabled = process.env.ENABLE_OPEN_API_DOCS === "true";
  await page.goto("./");
  const docsLinks = page.locator(`a[href="${api}/docs"]`);
  if (enabled) {
    await expect(docsLinks.first()).toBeAttached();
    const spec = await request.get(`${api}/openapi.json`);
    await expect(spec).toBeOK();
    expect(await spec.json()).toMatchObject({
      paths: {
        "/private/data": { get: { operationId: "private.data", security: [{ authCookie: [] }] } }
      }
    });
  } else {
    await expect(docsLinks).toHaveCount(0);
  }
});
