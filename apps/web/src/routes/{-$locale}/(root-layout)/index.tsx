import { createFileRoute } from "@tanstack/react-router";

import { sitemapDate } from "@tsu-stack/seo/discovery";
import { createFaqJsonLd } from "@tsu-stack/seo/json-ld";

import { getProjectDescription } from "@/shared/lib/project-description.lib";
import { generateAppSeo } from "@/shared/lib/seo";

import { getHomeFaq, HomePage } from "@/pages/home";

import { publicMarkdownPaths } from "@/config/app.config";

export const Route = createFileRoute("/{-$locale}/(root-layout)/")({
  staticData: { sitemap: { lastModified: sitemapDate("2026-12-04") } },
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: publicMarkdownPaths.home,
        locale: params.locale
      },
      description: getProjectDescription(),
      jsonLd: [createFaqJsonLd(getHomeFaq())]
    }),
  component: HomePage
});
