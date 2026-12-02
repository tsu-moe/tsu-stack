import { SCHEMA_ORG_CONTEXT } from "#@/json-ld/constants/schema-org.constant";
import { type JsonLdObject } from "#@/json-ld/types/json-ld.type";

export function createWebsiteJsonLd(identity: { description: string; name: string; url: string }): JsonLdObject {
  return { "@context": SCHEMA_ORG_CONTEXT, "@type": "WebSite", ...identity };
}
