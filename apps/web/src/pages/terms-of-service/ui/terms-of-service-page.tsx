import { type ComponentType } from "react";

import { m } from "@tsu-stack/i18n/messages";
import { baseLocale } from "@tsu-stack/i18n/runtime";

import TermsOfService from "@/pages/terms-of-service/content/terms-of-service.mdx";

import { projectIdentity } from "@/config/app.config";

const translations = import.meta.glob<ComponentType>("../content/terms-of-service.*.mdx", {
  eager: true,
  import: "default"
});

export function TermsOfServicePage({ locale = baseLocale }: { locale?: string }) {
  if (!projectIdentity.publishedLegalPages) {
    return (
      <>
        <h1>{m.footer__terms_of_service()}</h1>
        <p role="note">{m.legal__review_notice()}</p>
      </>
    );
  }
  const Content = translations[`../content/terms-of-service.${locale}.mdx`] ?? TermsOfService;
  return <Content />;
}
