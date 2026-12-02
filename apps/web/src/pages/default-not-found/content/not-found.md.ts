import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { m } from "@tsu-stack/i18n/messages";
import { localizeUrl, type Locale } from "@tsu-stack/i18n/runtime";
import { markdownHeading, markdownLink, markdownParagraph } from "@tsu-stack/seo/discovery";

import { appConfig } from "@/config/app.config";
import { siteDiscoveryPaths } from "@/config/site-discovery.config";

export function getNotFoundMarkdownBlocks(locale: Locale) {
  const options = { locale };
  const { url } = appConfig.site;
  const homepage = localizeUrl(url, options).href;
  return [
    markdownHeading(1, m.error_404__title(undefined, options)),
    markdownParagraph(
      m.error_404__description_line_1(undefined, options),
      " ",
      m.error_404__description_line_2(undefined, options)
    ),
    markdownParagraph(markdownLink(m.error_404__go_home(undefined, options), homepage)),
    markdownParagraph(
      markdownLink(
        m.error_404__agent_index(undefined, options),
        resolvePublicAssetUrl(url, siteDiscoveryPaths.agentIndex)
      )
    ),
    markdownParagraph(
      markdownLink(m.error_404__sitemap(undefined, options), resolvePublicAssetUrl(url, siteDiscoveryPaths.sitemap))
    )
  ];
}
