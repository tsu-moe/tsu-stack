import { createFileRoute } from "@tanstack/react-router";

import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { createRobotsResponse } from "@tsu-stack/seo/discovery";

import { appConfig } from "@/config/app.config";
import { siteDiscoveryPaths } from "@/config/site-discovery.config";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        createRobotsResponse({
          contentSignals: appConfig.site.discovery.contentSignals,
          sitemapUrl: resolvePublicAssetUrl(appConfig.site.url, siteDiscoveryPaths.sitemap)
        })
    }
  }
});
