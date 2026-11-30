import { createMiddleware } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";

import { getUser } from "#@/tanstack-start/server/get-user.server";

/**
 * Requires a session and adds the user to the request context. The session
 * lookup honors Better Auth's cookie cache.
 */
export const authMiddleware = createMiddleware().server(async ({ next }) => {
  const user = await getUser();

  if (!user) {
    setResponseStatus(401);
    throw new Error("Unauthorized");
  }

  return next({ context: { user } });
});

/**
 * Requires a fresh session and adds the user to the request context. Use it
 * when the operation must observe session revocation immediately.
 */
export const freshAuthMiddleware = createMiddleware().server(async ({ next }) => {
  const user = await getUser({ disableCookieCache: true });

  if (!user) {
    setResponseStatus(401);
    throw new Error("Unauthorized");
  }

  return next({ context: { user } });
});
