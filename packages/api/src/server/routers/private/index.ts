import { openapi } from "@orpc/openapi";

import { protectedProcedure } from "#@/server/procedures/factory";
import { PrivateDataOutputSchema } from "#@/server/routers/private/types/private-data.type";

export const privateRouter = {
  data: protectedProcedure
    .meta(
      openapi({
        description: "Returns the ID and name from the current session.",
        method: "GET",
        operationId: "private.data",
        summary: "Read the signed-in user",
        tags: ["Account"]
      })
    )
    .errors({ UNAUTHORIZED: {} })
    .output(PrivateDataOutputSchema)
    .handler(({ context }) => {
      const { id, name } = context.session.user;
      return {
        message: "This is private",
        user: { id, name }
      };
    })
};
