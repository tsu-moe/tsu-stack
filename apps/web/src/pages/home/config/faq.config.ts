import { m } from "@tsu-stack/i18n/messages";
import { type Locale } from "@tsu-stack/i18n/runtime";

import { scaffoldCommand } from "./setup-steps.config";

export const homeFaqEntries = [
  { id: "about", question: m.home_page__faq_about_question, answer: m.home_page__faq_about_answer },
  { id: "included", question: m.home_page__faq_included_question, answer: m.home_page__faq_included_answer },
  {
    id: "start",
    question: m.home_page__faq_start_question,
    answer: (_inputs: undefined, options?: { locale: Locale }) =>
      m.home_page__faq_start_answer({ command: scaffoldCommand }, options)
  },
  { id: "styling", question: m.home_page__faq_styling_question, answer: m.home_page__faq_styling_answer },
  { id: "locales", question: m.home_page__faq_locales_question, answer: m.home_page__faq_locales_answer },
  { id: "deploy", question: m.home_page__faq_deploy_question, answer: m.home_page__faq_deploy_answer }
];
