import { expect, it } from "vite-plus/test";

import { createPublisherJsonLd, createWebsiteJsonLd } from "#@/json-ld/index";

it("links the website to the configured publisher", () => {
  const url = "https://example.test/app/";
  const publisher = createPublisherJsonLd({
    id: new URL("#publisher", url).href,
    name: "Example Publisher",
    type: "Organization",
    url: "https://publisher.example.test/"
  });
  const website = createWebsiteJsonLd({
    description: "An example application.",
    id: new URL("#website", url).href,
    name: "Example App",
    publisherId: new URL("#publisher", url).href,
    url
  });

  expect(publisher).toMatchObject({ "@context": "https://schema.org", "@type": "Organization" });
  expect(website.publisher).toEqual({ "@id": publisher["@id"] });
  expect(website["@id"]).not.toBe(publisher["@id"]);
});

it("omits optional identity fields when they are unset", () => {
  const website = createWebsiteJsonLd({
    description: "An example application.",
    name: "Example App",
    url: "https://example.test/"
  });
  const publisher = createPublisherJsonLd({
    id: "https://example.test/#publisher",
    name: "Example Publisher",
    type: "Person"
  });

  expect(website).not.toHaveProperty("publisher");
  expect(website).not.toHaveProperty("image");
  expect(publisher).not.toHaveProperty("url");
  expect(publisher).not.toHaveProperty("image");
});
