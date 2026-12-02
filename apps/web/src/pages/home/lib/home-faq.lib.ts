import { getLocale } from "@tsu-stack/i18n/runtime";

import { homeFaqEntries } from "@/pages/home/config/faq.config";

export function getHomeFaq(locale = getLocale()) {
  const options = { locale };
  return homeFaqEntries.map(({ id, question, answer }) => {
    return {
      id,
      question: question(undefined, options),
      answer: answer(undefined, options)
    };
  });
}
