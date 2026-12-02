import { type ContentSignals } from "@tsu-stack/seo/discovery";

type SiteDiscoveryConfig = {
  contentSignals?: ContentSignals;
  sitemapLastModified?: Readonly<Record<`/${string}`, `${number}-${number}-${number}`>>;
};

export const siteDiscovery: SiteDiscoveryConfig = {
  contentSignals: {
    "ai-train": "no",
    search: "yes",
    "ai-input": "yes"
  },
  sitemapLastModified: {
    "/privacy-policy": "2026-11-28",
    "/de/privacy-policy": "2026-11-28"
  }
};
