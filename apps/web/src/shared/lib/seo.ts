import { resolvePublicAssetUrl } from "@tsu-stack/core/assets";
import { m } from "@tsu-stack/i18n/messages";
import { getLocale } from "@tsu-stack/i18n/runtime";
import {
  createWebsiteJsonLd,
  generateTanStackStartSeo,
  type GenerateTanStackStartSeoParams,
  type TanStackStartSeoAlternates,
  type TanStackStartSeoSite
} from "@tsu-stack/seo";
import { createPublisherJsonLd } from "@tsu-stack/seo/json-ld";

import { getProjectDescription } from "@/shared/lib/project-description.lib";

import { appConfig, projectIdentity, publicMarkdownPaths } from "@/config/app.config";

const site = {
  applicationName: appConfig.site.shortName,
  basePath: appConfig.site.basePath,
  baseUrl: appConfig.site.baseUrl,
  defaultImages: [
    {
      alt: appConfig.site.shortName,
      height: 630,
      type: "image/png",
      url: resolvePublicAssetUrl(appConfig.site.url, "/og/index.png"),
      width: 1200
    }
  ],
  defaultTitle: appConfig.site.shortName,
  siteName: appConfig.site.shortName,
  titleTemplate: `%s | ${appConfig.site.shortName}`
} satisfies TanStackStartSeoSite;

type AppSeoOptions = Omit<GenerateTanStackStartSeoParams, "alternates" | "site"> & {
  alternates?: Omit<TanStackStartSeoAlternates, "baseLocale" | "locales">;
};

export function generateAppSeo({ alternates, ...options }: AppSeoOptions) {
  const locale = appConfig.i18n.locales.find((item) => item === alternates?.locale) ?? getLocale();
  const jsonLd = [...(options.jsonLd ?? [])];
  if (options.includeDocumentMeta) {
    const { shortName, url } = appConfig.site;
    const { publisher } = projectIdentity;
    const publisherId = publisher ? new URL("#publisher", url).href : undefined;
    if (publisher && publisherId) jsonLd.push(createPublisherJsonLd({ ...publisher, id: publisherId }));
    jsonLd.push(
      createWebsiteJsonLd({
        id: new URL("#website", url).href,
        name: shortName,
        url,
        description: getProjectDescription(locale),
        publisherId
      })
    );
  }
  return generateTanStackStartSeo({
    ...options,
    jsonLd,
    markdownAlternate:
      options.markdownAlternate ??
      Object.values(publicMarkdownPaths).some((path) => path === alternates?.canonicalPath),
    alternates: alternates
      ? {
          ...alternates,
          baseLocale: appConfig.i18n.baseLocale,
          locales: appConfig.i18n.locales
        }
      : undefined,
    site: {
      ...site,
      defaultDescription: projectIdentity.description ?? m.site__seo_description(undefined, { locale }),
      titleTemplate: options.title ? site.titleTemplate : undefined
    }
  });
}
