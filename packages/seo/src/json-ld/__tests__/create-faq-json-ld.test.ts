import { expect, it } from "vite-plus/test";

import { createFaqJsonLd } from "#@/json-ld/index";

it("describes each visible question and its accepted answer", () => {
  const faqs = [
    { question: "What is the product?", answer: "A starter." },
    { question: "Where can I use it?", answer: "On a public site." }
  ];

  expect(createFaqJsonLd(faqs)).toEqual({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      { "@type": "Question", name: faqs[0]!.question, acceptedAnswer: { "@type": "Answer", text: faqs[0]!.answer } },
      { "@type": "Question", name: faqs[1]!.question, acceptedAnswer: { "@type": "Answer", text: faqs[1]!.answer } }
    ]
  });
});

it("omits the FAQ schema when the page has no FAQs", () => {
  expect(createFaqJsonLd([])).toBeUndefined();
});
