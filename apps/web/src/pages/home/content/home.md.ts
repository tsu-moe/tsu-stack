import { m } from "@tsu-stack/i18n/messages";
import { type Locale } from "@tsu-stack/i18n/runtime";
import { markdownCode, markdownHeading, markdownLink, markdownParagraph } from "@tsu-stack/seo/discovery";

import { repositoryUrl, scaffoldingUrl } from "@/shared/config/project-links.config";

import { getHomeFaq } from "@/pages/home/config/faq.config";
import { setupSteps } from "@/pages/home/config/setup-steps.config";

export function getHomeMarkdownBlocks(locale: Locale) {
  const options = { locale };
  return [
    markdownHeading(1, m.home_page__hero_title(undefined, options)),
    markdownParagraph(m.home_page__hero_description(undefined, options)),
    markdownParagraph(
      markdownLink(m.home_page__cta_documentation(undefined, options), scaffoldingUrl),
      " · ",
      markdownLink(m.home_page__hero_cta(undefined, options), repositoryUrl)
    ),
    markdownHeading(2, m.home_page__setup_journey_title(undefined, options)),
    markdownParagraph(m.home_page__setup_journey_subtitle(undefined, options)),
    ...setupSteps.flatMap(({ title, description, lines }) => [
      markdownHeading(3, title(undefined, options)),
      markdownParagraph(description(undefined, options)),
      ...lines.flatMap(({ prompt, text: command }) =>
        prompt === "$" && typeof command === "string" ? [markdownCode(command, "sh")] : []
      )
    ]),
    markdownHeading(2, m.home_page__faq_title(undefined, options)),
    markdownParagraph(m.home_page__faq_description(undefined, options)),
    ...getHomeFaq(locale).flatMap(({ question, answer }) => [markdownHeading(3, question), markdownParagraph(answer)])
  ];
}
