import { openapi } from "@orpc/openapi";
import { ORPCError, os } from "@orpc/server";

import { createAuth } from "@tsu-stack/auth";

import { type OrpcContext } from "#@/server/context/types/orpc-context.type";

export const publicProcedure = os.$context<OrpcContext>();

const requireAuth = publicProcedure.middleware(async ({ context, next }) => {
  context.resHeaders?.set("Cache-Control", "private, no-store");

  if (!context.session?.user) {
    throw new ORPCError("UNAUTHORIZED");
  }
  return next({
    context: {
      session: context.session
    }
  });
});

export const protectedProcedure = publicProcedure.use(requireAuth).meta(
  openapi({
    spec: (spec) => {
      return {
        ...spec,
        security: [{ authCookie: [] }]
      };
    }
  })
);

export const freshProtectedProcedure = protectedProcedure.use(
  publicProcedure.middleware(async ({ context, next }) => {
    const session = await createAuth().api.getSession({
      headers: context.requestHeaders,
      query: { disableCookieCache: true }
    });

    if (!session?.user) {
      throw new ORPCError("UNAUTHORIZED");
    }

    return next({ context: { session } });
  })
);
