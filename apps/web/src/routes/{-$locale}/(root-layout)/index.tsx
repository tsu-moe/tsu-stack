import { createFileRoute } from "@tanstack/react-router";

import { m } from "@tsu-stack/i18n/messages";
import { sitemapDate } from "@tsu-stack/seo/discovery";
import { createFaqJsonLd } from "@tsu-stack/seo/json-ld";

import { generateAppSeo } from "@/shared/lib/seo";

import { getHomeFaq, HomePage } from "@/pages/home";

import { publicMarkdownPaths } from "@/config/public-markdown.config";

export const Route = createFileRoute("/{-$locale}/(root-layout)/")({
  staticData: { sitemap: { lastModified: sitemapDate("2026-12-02") } },
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: publicMarkdownPaths.home,
        locale: params.locale
      },
      description: m.home_page__hero_description(),
      jsonLd: [createFaqJsonLd(getHomeFaq())]
    }),
  component: HomePage
});
