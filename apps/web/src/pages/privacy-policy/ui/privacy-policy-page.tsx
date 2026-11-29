import { type ComponentType } from "react";

import { baseLocale } from "@tsu-stack/i18n/runtime";

import PrivacyPolicy from "@/pages/privacy-policy/content/privacy-policy.mdx";

const translations = import.meta.glob<ComponentType>("../content/privacy-policy.*.mdx", {
  eager: true,
  import: "default"
});

export function PrivacyPolicyPage({ locale = baseLocale }: { locale?: string }) {
  const Content = translations[`../content/privacy-policy.${locale}.mdx`] ?? PrivacyPolicy;
  return <Content />;
}
