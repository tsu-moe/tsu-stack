import { appendResponseHeader, getRequest } from "@tanstack/react-start/server";
import "@tanstack/react-start/server-only";

import { createAuth } from "#@/server/auth";
import { type GetUserServerQuery } from "#@/tanstack-start/types/auth-query.type";

export async function getUser(query?: GetUserServerQuery) {
  if (process.env.IS_BUILD === "true") return null;

  const session = await createAuth().api.getSession({
    headers: getRequest().headers,
    query,
    returnHeaders: true
  });

  // Forward any Set-Cookie headers to the client, e.g. for session/cache refresh
  const cookies = session.headers?.getSetCookie();
  if (cookies?.length) {
    for (const cookie of cookies) {
      appendResponseHeader("Set-Cookie", cookie);
    }
  }

  return session.response?.user ?? null;
}
