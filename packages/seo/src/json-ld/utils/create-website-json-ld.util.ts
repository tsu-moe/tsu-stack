import { SCHEMA_ORG_CONTEXT } from "#@/json-ld/constants/schema-org.constant";
import { type JsonLdObject } from "#@/json-ld/types/json-ld.type";

/** Supply a publisher ID when the page also describes that publisher. */
export function createWebsiteJsonLd({
  description,
  id,
  imageUrl,
  name,
  publisherId,
  url
}: {
  description: string;
  id?: string;
  imageUrl?: string;
  name: string;
  publisherId?: string;
  url: string;
}): JsonLdObject {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "WebSite",
    ...(id ? { "@id": id } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(publisherId ? { publisher: { "@id": publisherId } } : {}),
    description,
    name,
    url
  };
}
