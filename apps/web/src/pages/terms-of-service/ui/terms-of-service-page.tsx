import { type ComponentType } from "react";

import { baseLocale } from "@tsu-stack/i18n/runtime";

import TermsOfService from "@/pages/terms-of-service/content/terms-of-service.mdx";

const translations = import.meta.glob<ComponentType>("../content/terms-of-service.*.mdx", {
  eager: true,
  import: "default"
});

export function TermsOfServicePage({ locale = baseLocale }: { locale?: string }) {
  const Content = translations[`../content/terms-of-service.${locale}.mdx`] ?? TermsOfService;
  return <Content />;
}
