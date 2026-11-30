import { type Context as HonoContext } from "hono";

import { type RequestLogger } from "@tsu-stack/logger/server";

export type CreateContextOptions = {
  context: HonoContext;
  logger: RequestLogger;
  resolveSession?: boolean;
};
