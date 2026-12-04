import {
  BookOpenIcon,
  CircleHelpIcon,
  CodeIcon,
  DatabaseIcon,
  FileTextIcon,
  GitPullRequestIcon,
  GlobeIcon,
  PackageIcon,
  PanelsTopLeftIcon,
  ScaleIcon,
  ShieldCheckIcon,
  TerminalIcon,
  WorkflowIcon
} from "lucide-react";

import { m } from "@tsu-stack/i18n/messages";

import { type SiteLayoutLinkItem } from "@/widgets/site-layout/types";

import { apiLinks, githubRepositoryUrl, projectIdentity } from "@/config/app.config";

export const desktopNavMediaQuery = "(min-width: 64rem)";

export function getHomeNavigation() {
  const { documentationUrl, repositoryUrl } = projectIdentity;
  const source = githubRepositoryUrl && `${githubRepositoryUrl}/tree/HEAD`;
  const application: SiteLayoutLinkItem[] = source
    ? [
        {
          label: m.navbar__web_app(),
          description: m.navbar__web_description(),
          href: `${source}/apps/web`,
          icon: <CodeIcon />
        },
        {
          label: m.navbar__api(),
          description: m.navbar__api_description(),
          href: `${source}/apps/server`,
          icon: <WorkflowIcon />
        },
        {
          label: m.navbar__ui_components(),
          description: m.navbar__ui_components_description(),
          href: `${source}/packages/ui`,
          icon: <PanelsTopLeftIcon />
        }
      ]
    : [];
  const foundations: SiteLayoutLinkItem[] = source
    ? [
        {
          label: m.navbar__database(),
          description: m.navbar__database_description(),
          href: `${source}/packages/db`,
          icon: <DatabaseIcon />
        },
        {
          label: m.navbar__authentication(),
          description: m.navbar__authentication_description(),
          href: `${source}/packages/auth`,
          icon: <ShieldCheckIcon />
        },
        {
          label: m.navbar__locale(),
          description: m.navbar__locale_description(),
          href: `${source}/packages/i18n`,
          icon: <GlobeIcon />
        }
      ]
    : [];
  const guides: SiteLayoutLinkItem[] = [
    ...(documentationUrl
      ? [
          {
            label: m.home_page__cta_documentation(),
            href: documentationUrl,
            icon: <BookOpenIcon />
          }
        ]
      : []),
    { label: m.navbar__faq(), href: "#faq", icon: <CircleHelpIcon /> }
  ];
  const project: SiteLayoutLinkItem[] = githubRepositoryUrl
    ? [
        {
          label: m.navbar__issues(),
          description: m.navbar__issues_description(),
          href: `${githubRepositoryUrl}/issues`,
          icon: <FileTextIcon />
        },
        { label: m.navbar__pull_requests(), href: `${githubRepositoryUrl}/pulls`, icon: <GitPullRequestIcon /> },
        { label: m.navbar__license(), href: `${githubRepositoryUrl}/blob/HEAD/LICENSE`, icon: <ScaleIcon /> }
      ]
    : [];

  const setup = {
    label: m.home_page__setup_link(),
    description: m.home_page__setup_link_description(),
    href: "#request-path",
    icon: <TerminalIcon aria-hidden="true" />
  };
  const releases = githubRepositoryUrl
    ? {
        label: m.navbar__releases(),
        description: m.navbar__releases_description(),
        href: `${githubRepositoryUrl}/releases`,
        icon: <PackageIcon />
      }
    : undefined;

  const directLinks = [
    ...(apiLinks ? [{ label: m.navbar__api_docs(), href: apiLinks.docs }] : []),
    ...(repositoryUrl ? [{ label: m.footer__github(), href: repositoryUrl }] : [])
  ];

  return { application, foundations, guides, project, setup, releases, directLinks };
}
