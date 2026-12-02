import { type ComponentType } from "react";

import { m } from "@tsu-stack/i18n/messages";
import { baseLocale } from "@tsu-stack/i18n/runtime";

import PrivacyPolicy from "@/pages/privacy-policy/content/privacy-policy.mdx";

import { projectIdentity } from "@/config/app.config";

const translations = import.meta.glob<ComponentType>("../content/privacy-policy.*.mdx", {
  eager: true,
  import: "default"
});

export function PrivacyPolicyPage({ locale = baseLocale }: { locale?: string }) {
  if (!projectIdentity.publishedLegalPages) {
    return (
      <>
        <h1>{m.footer__privacy_policy()}</h1>
        <p role="note">{m.legal__review_notice()}</p>
      </>
    );
  }
  const Content = translations[`../content/privacy-policy.${locale}.mdx`] ?? PrivacyPolicy;
  return <Content />;
}
