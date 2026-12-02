import { expect, it } from "vite-plus/test";

import { createWebsiteJsonLd } from "#@/json-ld/index";
import { generateTanStackStartSeo } from "#@/tanstack-start/generate-tanstack-start-seo";

it.each([
  { basePath: undefined, page: "https://example.test/terms" },
  { basePath: "/products/web/", page: "https://example.test/products/web/terms" }
])("builds canonical and Open Graph URLs for mount $basePath", ({ basePath, page }) => {
  const head = generateTanStackStartSeo({
    alternates: { canonicalPath: "/terms" },
    site: { basePath, baseUrl: "https://example.test", defaultTitle: "Example" }
  });

  expect(head.links).toContainEqual({ href: page, rel: "canonical" });
  expect(head.meta).toContainEqual({ content: page, property: "og:url" });
});

it.each([
  ["/img/preview.png", "https://example.test/products/web/img/preview.png"],
  ["https://cdn.example.test/preview.png", "https://cdn.example.test/preview.png"],
  ["//cdn.example.test/preview.png", "https://cdn.example.test/preview.png"]
])("resolves social image %s for a subpath deployment", (url, expectedUrl) => {
  const head = generateTanStackStartSeo({
    images: [{ url }],
    site: { basePath: "/products/web/", baseUrl: "https://example.test", defaultTitle: "Example" }
  });

  expect(head.meta).toContainEqual({ content: expectedUrl, property: "og:image" });
  expect(head.meta).toContainEqual({ content: expectedUrl, name: "twitter:image" });
});

it("preserves a route's explicit crawler restrictions", () => {
  const head = generateTanStackStartSeo({
    robots: { index: false, follow: false, noarchive: true },
    site: { baseUrl: "https://example.test", defaultTitle: "Example" }
  });

  expect(head.meta).toEqual(
    expect.arrayContaining([
      { content: "noindex, nofollow, noarchive", name: "robots" },
      { content: "noindex, nofollow, noarchive", name: "googlebot" }
    ])
  );
});

it.each(["https://preview.example.test", "https://production.example.test"])(
  "uses the active site URL and safely serializes the site identity on %s",
  (baseUrl) => {
    const identity = {
      description: "Includes an example </script> delimiter.",
      name: "Example",
      url: `${baseUrl}/web`
    };
    const head = generateTanStackStartSeo({
      jsonLd: [undefined, createWebsiteJsonLd(identity)],
      site: { baseUrl, defaultTitle: "Example" }
    });
    expect(head.scripts).toHaveLength(1);
    const script = head.scripts![0]!;
    expect(script.type).toBe("application/ld+json");
    expect(script.children).not.toContain("<");
    expect(JSON.parse(script.children)).toMatchObject({
      "@type": "WebSite",
      ...identity
    });
  }
);

it.each([
  { canonicalPath: "/" as const, markdown: "https://example.test/web/index.md" },
  { canonicalPath: "/resources" as const, markdown: "https://example.test/web/resources.md" }
])("advertises the Markdown URL for $canonicalPath", ({ canonicalPath, markdown }) => {
  const head = generateTanStackStartSeo({
    alternates: { canonicalPath },
    markdownAlternate: true,
    site: { baseUrl: "https://example.test", basePath: "/web", defaultTitle: "Example" }
  });
  expect(head.links).toContainEqual({ href: markdown, rel: "alternate", type: "text/markdown" });
});
