import { SCHEMA_ORG_CONTEXT } from "#@/json-ld/constants/schema-org.constant";
import { type JsonLdObject } from "#@/json-ld/types/json-ld.type";

/** Pass the questions and answers shown on the page. An empty list emits no FAQ schema. */
export function createFaqJsonLd(faqs: ReadonlyArray<{ question: string; answer: string }>): JsonLdObject | undefined {
  if (faqs.length === 0) return;

  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => {
      return {
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer }
      };
    })
  };
}
