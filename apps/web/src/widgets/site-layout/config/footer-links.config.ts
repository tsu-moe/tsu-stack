import { m } from "@tsu-stack/i18n/messages";

import { apiLinks, githubRepositoryUrl, projectIdentity } from "@/config/app.config";

export function getFooterExploreLinks() {
  return [
    { label: m.home_page__setup_link(), href: "#request-path" },
    { label: m.navbar__faq(), href: "#faq" },
    ...(apiLinks ? [{ label: m.navbar__api_docs(), href: apiLinks.docs }] : [])
  ];
}

export function getFooterProjectLinks() {
  const { repositoryUrl } = projectIdentity;
  return [
    ...(repositoryUrl ? [{ label: m.footer__github(), href: repositoryUrl }] : []),
    ...(githubRepositoryUrl ? [{ label: m.navbar__releases(), href: `${githubRepositoryUrl}/releases` }] : [])
  ];
}
