import { m } from "@tsu-stack/i18n/messages";
import { type Locale } from "@tsu-stack/i18n/runtime";
import { markdownCode, markdownHeading, markdownLink, markdownParagraph } from "@tsu-stack/seo/discovery";

import { getProjectDescription } from "@/shared/lib/project-description.lib";

import { setupSteps } from "@/pages/home/config/setup-steps.config";
import { getHomeFaq } from "@/pages/home/lib/home-faq.lib";

import { projectIdentity } from "@/config/app.config";

export function getHomeMarkdownBlocks(locale: Locale) {
  const options = { locale };
  const { documentationUrl, cliReferenceUrl, repositoryUrl } = projectIdentity;
  return [
    markdownHeading(1, m.home_page__hero_title(undefined, options)),
    markdownParagraph(getProjectDescription(locale)),
    ...(documentationUrl
      ? [markdownParagraph(markdownLink(m.home_page__cta_documentation(undefined, options), documentationUrl))]
      : []),
    ...(repositoryUrl
      ? [markdownParagraph(markdownLink(m.home_page__hero_cta(undefined, options), repositoryUrl))]
      : []),
    markdownHeading(2, m.home_page__setup_journey_title(undefined, options)),
    markdownParagraph(m.home_page__setup_journey_subtitle(undefined, options)),
    ...setupSteps.flatMap(({ title, description, command }) => [
      markdownHeading(3, title(undefined, options)),
      markdownParagraph(description(undefined, options)),
      ...(command ? [markdownCode(command, "sh")] : [])
    ]),
    ...(cliReferenceUrl
      ? [markdownParagraph(markdownLink(m.home_page__cli_reference(undefined, options), cliReferenceUrl))]
      : []),
    markdownHeading(2, m.home_page__faq_title(undefined, options)),
    markdownParagraph(m.home_page__faq_description(undefined, options)),
    ...getHomeFaq(locale).flatMap(({ question, answer }) => [markdownHeading(3, question), markdownParagraph(answer)])
  ];
}
