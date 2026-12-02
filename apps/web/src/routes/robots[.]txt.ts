import { createFileRoute } from "@tanstack/react-router";

import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { createRobotsResponse } from "@tsu-stack/seo/discovery";

import { appConfig, projectIdentity, siteDiscoveryPaths } from "@/config/app.config";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        createRobotsResponse({
          contentSignals: projectIdentity.contentSignals,
          sitemapUrl: resolvePublicAssetUrl(appConfig.site.url, siteDiscoveryPaths.sitemap)
        })
    }
  }
});
