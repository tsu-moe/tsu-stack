import { createFileRoute } from "@tanstack/react-router";

import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { m } from "@tsu-stack/i18n/messages";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";
import { getMarkdownPath } from "@tsu-stack/seo/discovery";

import { getProjectDescription } from "@/shared/lib/project-description.lib";

import { apiLinks, appConfig, projectIdentity, publicMarkdownPaths, siteDiscoveryPaths } from "@/config/app.config";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { createLlmsTextResponse } = await import("@tsu-stack/seo/discovery/markdown");
        const { name, documentationUrl, cliReferenceUrl, repositoryUrl, publishedLegalPages, supportUrl } =
          projectIdentity;
        const { url } = appConfig.site;
        const locale = appConfig.i18n.baseLocale;
        const resources = [
          { title: name, url: resolvePublicAssetUrl(url, getMarkdownPath(publicMarkdownPaths.home)) },
          { title: "Sitemap", url: resolvePublicAssetUrl(url, siteDiscoveryPaths.sitemap) },
          {
            title: m.footer__privacy_policy(undefined, { locale }),
            url: publishedLegalPages ? resolvePublicAssetUrl(url, "/privacy-policy" satisfies NavigateTo) : undefined
          },
          { title: "Documentation", url: documentationUrl },
          { title: m.home_page__cli_reference(undefined, { locale }), url: cliReferenceUrl },
          { title: "Source repository", url: repositoryUrl },
          { title: "Support", url: supportUrl },
          { title: "OpenAPI", url: apiLinks?.spec }
        ];
        const links = new Map<string, { title: string; url: string }>();
        for (const resource of resources) {
          if (resource.url && !links.has(resource.url)) {
            links.set(resource.url, { title: resource.title, url: resource.url });
          }
        }
        return createLlmsTextResponse({
          title: name,
          summary: getProjectDescription(locale),
          usage: {
            heading: m.site__agent_usage_heading(undefined, { locale }),
            text: m.site__agent_usage(undefined, { locale })
          },
          resources: { heading: m.footer__explore(undefined, { locale }), links: [...links.values()] }
        });
      }
    }
  }
});
