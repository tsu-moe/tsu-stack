import { createFileRoute } from "@tanstack/react-router";

import { m } from "@tsu-stack/i18n/messages";
import { sitemapDate } from "@tsu-stack/seo/discovery";

import { generateAppSeo } from "@/shared/lib/seo";

import { PrivacyPolicyPage } from "@/pages/privacy-policy";

import { appConfig, projectIdentity } from "@/config/app.config";

export const Route = createFileRoute("/{-$locale}/(root-layout)/(legal-layout)/privacy-policy/")({
  staticData: projectIdentity.publishedLegalPages ? { sitemap: { lastModified: sitemapDate("2026-12-02") } } : {},
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: "/privacy-policy",
        locale: params.locale
      },
      description: m.privacy_policy_page__seo_description({ siteName: appConfig.site.shortName }),
      title: m.privacy_policy_page__seo_title(),
      robots: projectIdentity.publishedLegalPages ? undefined : { index: false, follow: false }
    }),
  component: PrivacyPolicyRoute
});

function PrivacyPolicyRoute() {
  const { locale } = Route.useParams();
  return <PrivacyPolicyPage locale={locale} />;
}
