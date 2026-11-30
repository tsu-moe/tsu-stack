import { openapi } from "@orpc/openapi";

import { protectedProcedure } from "#@/server/procedures/factory";
import { PrivateDataOutputSchema } from "#@/server/routers/private/types/private-data.type";

export const privateRouter = {
  data: protectedProcedure
    .meta(
      openapi({
        description: "Test retrieving private data for authenticated users",
        method: "GET"
      })
    )
    .output(PrivateDataOutputSchema)
    .handler(({ context }) => {
      const { id, name } = context.session.user;
      return {
        message: "This is private",
        user: { id, name }
      };
    })
};
