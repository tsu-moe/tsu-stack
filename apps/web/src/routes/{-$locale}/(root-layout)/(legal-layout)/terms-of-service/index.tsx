import { createFileRoute } from "@tanstack/react-router";

import { m } from "@tsu-stack/i18n/messages";
import { sitemapDate } from "@tsu-stack/seo/discovery";

import { generateAppSeo } from "@/shared/lib/seo";

import { TermsOfServicePage } from "@/pages/terms-of-service";

import { appConfig, projectIdentity } from "@/config/app.config";

export const Route = createFileRoute("/{-$locale}/(root-layout)/(legal-layout)/terms-of-service/")({
  staticData: projectIdentity.publishedLegalPages ? { sitemap: { lastModified: sitemapDate("2026-12-02") } } : {},
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: "/terms-of-service",
        locale: params.locale
      },
      description: m.terms_of_service_page__seo_description({ siteName: appConfig.site.shortName }),
      title: m.terms_of_service_page__seo_title(),
      robots: projectIdentity.publishedLegalPages ? undefined : { index: false, follow: false }
    }),
  component: TermsOfServiceRoute
});

function TermsOfServiceRoute() {
  const { locale } = Route.useParams();
  return <TermsOfServicePage locale={locale} />;
}
