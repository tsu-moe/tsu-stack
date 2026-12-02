import { SCHEMA_ORG_CONTEXT } from "#@/json-ld/constants/schema-org.constant";
import { type JsonLdObject } from "#@/json-ld/types/json-ld.type";

export type JsonLdPublisher = {
  name: string;
  type: "Person" | "Organization";
  url?: string;
  imageUrl?: string;
};

/** Use an absolute ID shared by the publisher and its referring entities. */
export function createPublisherJsonLd({
  id,
  imageUrl,
  name,
  type,
  url
}: JsonLdPublisher & { id: string }): JsonLdObject {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": type,
    "@id": id,
    name,
    ...(url ? { url } : {}),
    ...(imageUrl ? { image: imageUrl } : {})
  };
}
