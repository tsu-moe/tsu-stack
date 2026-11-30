import { createLogger } from "evlog";
import { evlog as createEvlogHonoMiddleware } from "evlog/hono";
import { type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { every } from "hono/combine";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { routePath } from "hono/route";

import { REQUEST_ID_HEADER, resolveRequestId } from "#@/index";
import {
  ClientLogBatchSchema,
  type HonoLogIngestionOptions,
  type HonoLoggerMiddlewareOptions
} from "#@/server/hono/types/hono-log.type";
import { logSafely, reportLoggingFailure, requestLogger } from "#@/server/libs/evlog-request.lib";
import { type BrowserLogPayload } from "#@/shared/types/browser-log.type";

/**
 * Installs request logging on a Hono app. Use `c.get("log")` to enrich the
 * current request and `c.get("requestId")` to correlate downstream calls.
 * The middleware owns emission and echoes the validated ID in the response.
 *
 * @example
 * ```ts
 * import { honoLoggerMiddleware } from "@tsu-stack/logger/server/hono";
 *
 * app.use("/*", honoLoggerMiddleware({ exclude: ["/health/live", "/_logs/ingest"] }));
 * app.get("/orders", (c) => {
 *   c.get("log").set({ operation: "order.list" });
 *   return c.json({ orders: [] });
 * });
 * ```
 */
export function honoLoggerMiddleware(options: HonoLoggerMiddlewareOptions = {}): MiddlewareHandler {
  const { requestIdOptions = {}, ...evlogOptions } = options;
  const evlogMiddleware = createEvlogHonoMiddleware({
    ...evlogOptions,
    async enrich(ctx) {
      if (ctx.request) {
        ctx.request.path = typeof ctx.event.path === "string" ? ctx.event.path : "unmatched";
      }
      if (ctx.headers) {
        for (const header of Object.keys(ctx.headers)) {
          if (header !== REQUEST_ID_HEADER.toLowerCase()) delete ctx.headers[header];
        }
      }
      await evlogOptions.enrich?.(ctx);
    },
    async keep(ctx) {
      await evlogOptions.keep?.(ctx);
      if (typeof ctx.context?.event === "string") ctx.shouldKeep = true;
    }
  });

  return async (context, next) => {
    const { raw } = context.req;
    const requestId = resolveRequestId(raw.headers, requestIdOptions);
    if (raw.headers.get(REQUEST_ID_HEADER) !== requestId) {
      const headers = new Headers(raw.headers);
      headers.set(REQUEST_ID_HEADER, requestId);
      context.req.raw = new Request(raw, { headers });
    }
    context.set("requestId", requestId);
    context.header(requestIdOptions.headerName ?? REQUEST_ID_HEADER, requestId);

    let completed = false;
    try {
      return await evlogMiddleware(context, async () => {
        const logger = context.get("log");
        logSafely(() => logger.set({ path: "unmatched" }));
        context.set("log", requestLogger(logger));
        await next();
        completed = true;
        logSafely(() => {
          const route = routePath(context);
          if (route) logger.set({ path: route, route });
        });
      });
    } catch (error) {
      if (!completed) throw error;
      reportLoggingFailure();
    }
  };
}

/**
 * Accepts bounded JSON batches from the browser log transport. Mount it at
 * the endpoint configured by `initLog` and apply the app's rate limit there.
 * Incoming browser severity and fields stay under client provenance.
 *
 * @example
 * ```ts
 * import { honoLogIngestionMiddleware } from "@tsu-stack/logger/server/hono";
 *
 * app.post("/_logs/ingest", honoLogIngestionMiddleware());
 * ```
 */
export function honoLogIngestionMiddleware(options: HonoLogIngestionOptions = {}): MiddlewareHandler {
  const maxPayloadBytes = options.maxPayloadBytes ?? 64 * 1024;

  return every(
    bodyLimit({
      maxSize: maxPayloadBytes,
      onError: () => {
        throw new HTTPException(413, { message: "Log payload is too large" });
      }
    }),
    createMiddleware(async (c) => {
      if (c.req.header("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") {
        throw new HTTPException(415, { message: "Expected application/json" });
      }

      const result = await c.req.json().then(
        (body) => ClientLogBatchSchema.safeParse(body),
        () => {
          throw new HTTPException(400, { message: "Invalid JSON body" });
        }
      );
      if (!result.success) {
        throw new HTTPException(422, { message: "Invalid log batch" });
      }

      for (const payload of result.data) {
        emitClientLog(payload);
      }

      return c.body(null, 204);
    })
  );
}

function emitClientLog(payload: BrowserLogPayload) {
  const { timestamp, ...event } = payload.event;
  logSafely(() =>
    createLogger({
      client: { ...event, clientTimestamp: timestamp, requestId: payload.request?.requestId },
      source: "client"
    }).emit({ _forceKeep: true })
  );
}
