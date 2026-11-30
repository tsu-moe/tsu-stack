import { auth } from "@tsu-stack/auth/index";

import { type CreateContextOptions } from "#@/server/context/types/create-context.type";
import { type OrpcContext } from "#@/server/context/types/orpc-context.type";

export async function createContext({
  context,
  logger,
  resolveSession = true
}: CreateContextOptions): Promise<OrpcContext> {
  const requestHeaders = context.req.raw.headers;
  const session = resolveSession ? await auth.api.getSession({ headers: requestHeaders }) : null;
  return {
    logger,
    requestHeaders,
    session
  };
}
