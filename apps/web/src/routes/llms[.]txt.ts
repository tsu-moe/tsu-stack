import { createFileRoute } from "@tanstack/react-router";

import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { m } from "@tsu-stack/i18n/messages";

import { appConfig } from "@/config/app.config";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { createLlmsTextResponse } = await import("@tsu-stack/seo/discovery/markdown");
        const { shortName, url } = appConfig.site;
        const options = { locale: appConfig.i18n.baseLocale };
        return createLlmsTextResponse({
          title: shortName,
          summary: m.home_page__hero_description(undefined, options),
          usage: {
            heading: m.site__agent_usage_heading(undefined, options),
            text: m.site__agent_usage(undefined, options)
          },
          resources: {
            heading: m.footer__explore(undefined, options),
            links: [
              { title: shortName, url: resolvePublicAssetUrl(url, "/index.md") },
              {
                title: m.footer__privacy_policy(undefined, options),
                url: resolvePublicAssetUrl(url, "/privacy-policy")
              }
            ]
          }
        });
      }
    }
  }
});
