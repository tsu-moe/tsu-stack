import { type RouterClient } from "@orpc/server";

import { type AppRouter } from "#@/server/routers/types/app-router.type";

export type AppRouterClient = RouterClient<AppRouter>;
