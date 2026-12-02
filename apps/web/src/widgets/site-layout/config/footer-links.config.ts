import { m } from "@tsu-stack/i18n/messages";

import { apiLinks, repositoryUrl } from "@/shared/config/project-links.config";

export const authorProfileUrl = "https://github.com/tsu-moe";

export function getFooterExploreLinks() {
  return [
    { label: m.home_page__setup_link(), href: "#request-path" },
    { label: m.navbar__faq(), href: "#faq" },
    ...(apiLinks ? [{ label: m.navbar__api_docs(), href: apiLinks.docs }] : [])
  ];
}

export function getFooterProjectLinks() {
  return [
    { label: m.footer__github(), href: repositoryUrl },
    { label: m.navbar__releases(), href: `${repositoryUrl}/releases` }
  ];
}
