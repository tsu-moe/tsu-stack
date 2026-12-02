import { type ContentSignals } from "@tsu-stack/seo/discovery";

import { type FileRouteTypes } from "@/routeTree.gen";

type SiteDiscoveryConfig = {
  contentSignals?: ContentSignals;
};

export const siteDiscovery: SiteDiscoveryConfig = {
  contentSignals: {
    "ai-train": "no",
    search: "yes",
    "ai-input": "yes"
  }
};

export const siteDiscoveryPaths = {
  agentIndex: "/llms.txt",
  robots: "/robots.txt",
  sitemap: "/sitemap.xml"
} as const satisfies Readonly<Record<string, FileRouteTypes["fullPaths"]>>;

export const sitemapPolicy = {
  excludedGroups: ["(auth)", "(guest)"],
  changeFrequency: "weekly",
  priority: 0.8
} as const;
