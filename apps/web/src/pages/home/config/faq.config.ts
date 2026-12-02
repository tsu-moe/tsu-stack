import { m } from "@tsu-stack/i18n/messages";
import { getLocale } from "@tsu-stack/i18n/runtime";

const questions = [
  { id: "about", question: m.home_page__faq_about_question, answer: m.home_page__faq_about_answer },
  { id: "included", question: m.home_page__faq_included_question, answer: m.home_page__faq_included_answer },
  { id: "start", question: m.home_page__faq_start_question, answer: m.home_page__faq_start_answer },
  { id: "styling", question: m.home_page__faq_styling_question, answer: m.home_page__faq_styling_answer },
  { id: "locales", question: m.home_page__faq_locales_question, answer: m.home_page__faq_locales_answer },
  { id: "deploy", question: m.home_page__faq_deploy_question, answer: m.home_page__faq_deploy_answer }
];

export function getHomeFaq(locale = getLocale()) {
  const options = { locale };
  return questions.map(({ id, question, answer }) => {
    return {
      id,
      question: question(undefined, options),
      answer: answer(undefined, options)
    };
  });
}
