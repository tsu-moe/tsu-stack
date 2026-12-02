import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { m } from "@tsu-stack/i18n/messages";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";
import { getMarkdownPath } from "@tsu-stack/seo/discovery";

import { apiLinks } from "@/shared/config/project-links.config";

import { appConfig } from "@/config/app.config";
import { publicMarkdownPaths } from "@/config/public-markdown.config";

const { shortName, url } = appConfig.site;
const options = { locale: appConfig.i18n.baseLocale };

export const agentIndexContent = {
  title: shortName,
  summary: m.home_page__hero_description(undefined, options),
  usage: {
    heading: m.site__agent_usage_heading(undefined, options),
    text: m.site__agent_usage(undefined, options)
  },
  resources: {
    heading: m.footer__explore(undefined, options),
    links: [
      { title: shortName, url: resolvePublicAssetUrl(url, getMarkdownPath(publicMarkdownPaths.home)) },
      {
        title: m.footer__privacy_policy(undefined, options),
        url: resolvePublicAssetUrl(url, "/privacy-policy" satisfies NavigateTo)
      },
      ...(apiLinks ? [{ title: "OpenAPI", url: apiLinks.spec }] : [])
    ]
  }
};
