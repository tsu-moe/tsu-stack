import { createAuth } from "@tsu-stack/auth";

import { type CreateContextOptions } from "#@/server/context/types/create-context.type";
import { type OrpcContext } from "#@/server/context/types/orpc-context.type";

export async function createContext({
  logger,
  requestHeaders,
  resolveSession = true
}: CreateContextOptions): Promise<OrpcContext> {
  const session = resolveSession ? await createAuth().api.getSession({ headers: requestHeaders }) : null;
  return {
    logger,
    requestHeaders,
    session
  };
}
