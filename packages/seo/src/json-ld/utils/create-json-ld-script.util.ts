import { type JsonLd } from "#@/json-ld/types/json-ld.type";

/** Escapes script delimiters so the result can be embedded in an HTML script element. */
export function createJsonLdScript(jsonLd: JsonLd) {
  return {
    type: "application/ld+json" as const,
    children: JSON.stringify(jsonLd).replaceAll("<", "\\u003c")
  };
}
