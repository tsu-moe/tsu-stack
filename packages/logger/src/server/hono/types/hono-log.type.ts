import { type EvlogHonoOptions } from "evlog/hono";
import { z } from "zod";

import { type RequestLogger } from "#@/server/types/request-log.type";
import { type RequestIdOptions } from "#@/shared/request-id/types/request-id.type";
import { BrowserLogPayloadSchema } from "#@/shared/types/browser-log.type";

export const ClientLogBatchSchema = z.array(BrowserLogPayloadSchema).max(50);

/**
 * Hono app variables added by `honoLoggerMiddleware()`.
 *
 * @example
 * ```ts
 * import { Hono } from "hono";
 * import { type HonoLogVariables } from "@tsu-stack/logger/server/hono";
 *
 * const app = new Hono<HonoLogVariables>();
 * ```
 */
export type HonoLogVariables = { Variables: { log: RequestLogger; requestId: string } };

export type HonoLoggerMiddlewareOptions = EvlogHonoOptions & {
  requestIdOptions?: RequestIdOptions;
};

export type HonoLogIngestionOptions = {
  maxPayloadBytes?: number;
};
