import { createFileRoute } from "@tanstack/react-router";

import { getRouteTreePathsLocalized } from "@tsu-stack/i18n/tanstack-start/lib/get-route-tree-paths-localized";
import { createSitemapResponse, getIndexableSitemapEntries } from "@tsu-stack/seo/discovery";

import { appConfig } from "@/config/app.config";
import { routeTree } from "@/routeTree.gen";

export const Route = createFileRoute("/sitemap.xml")({
  preload: false,
  server: {
    handlers: {
      GET: () =>
        createSitemapResponse({
          baseUrl: appConfig.site.baseUrl,
          basePath: appConfig.site.basePath,
          entries: getIndexableSitemapEntries(getRouteTreePathsLocalized(routeTree), ["(auth)", "(guest)"]),
          changeFrequency: "weekly",
          priority: 0.8
        })
    }
  }
});
