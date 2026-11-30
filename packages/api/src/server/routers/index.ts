import { healthRouter } from "#@/server/routers/health/index";
import { privateRouter } from "#@/server/routers/private/index";

export const appRouter = {
  health: healthRouter,
  private: privateRouter
};
