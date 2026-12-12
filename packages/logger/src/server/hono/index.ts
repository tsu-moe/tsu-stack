import { createLogger, isLevelEnabled } from "evlog";
import { createMiddlewareLogger, getServiceForPath, shouldLog, type BaseEvlogOptions } from "evlog/toolkit";
import { type Context, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { every } from "hono/combine";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { routePath } from "hono/route";

import {
  readTraceContext,
  REQUEST_ID_HEADER,
  resolveRequestId,
  TRACEPARENT_HEADER,
  type RequestIdOptions
} from "#@/index";
import {
  keepRequestOutcome,
  logSafely,
  reportLoggingFailure,
  requestLogger,
  type RequestLogger
} from "#@/server/libs/evlog-request.lib";
import { BrowserLogBatchSchema, type BrowserLogPayload } from "#@/shared/lib/diagnostics.lib";

export type HonoLogVariables = { Variables: { log: RequestLogger; requestId: string } };
type HonoLoggerMiddlewareOptions = BaseEvlogOptions & { requestIdOptions?: RequestIdOptions };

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
  const { requestIdOptions = {}, include, exclude, routes, ...evlogOptions } = options;

  return async (context, next) => {
    const { raw } = context.req;
    const requestId = resolveRequestId(raw.headers, requestIdOptions);
    const trace = readTraceContext(raw.headers);
    const invalidTrace = !trace && (raw.headers.has(TRACEPARENT_HEADER) || raw.headers.has("tracestate"));
    if (raw.headers.get(REQUEST_ID_HEADER) !== requestId || invalidTrace) {
      const headers = new Headers(raw.headers);
      headers.set(REQUEST_ID_HEADER, requestId);
      if (invalidTrace) {
        headers.delete(TRACEPARENT_HEADER);
        headers.delete("tracestate");
      }
      context.req.raw = new Request(raw, { headers });
    }
    context.set("requestId", requestId);
    context.header(requestIdOptions.headerName ?? REQUEST_ID_HEADER, requestId);
    const rawPath = context.req.path;
    const selected = shouldLog(rawPath, include, exclude);
    const matchedPath = routePath(context, -1);

    const middleware = createMiddlewareLogger({
      ...evlogOptions,
      exclude: selected ? undefined : ["**"],
      method: raw.method,
      path: matchedPath || "unmatched",
      requestId,
      headers: { [REQUEST_ID_HEADER.toLowerCase()]: requestId },
      waitUntil: evlogOptions.waitUntil ?? honoWaitUntil(context),
      async enrich(ctx) {
        if (ctx.request && typeof ctx.event.path === "string") ctx.request.path = ctx.event.path;
        await evlogOptions.enrich?.(ctx);
      },
      async keep(ctx) {
        await evlogOptions.keep?.(ctx);
        if (keepRequestOutcome(ctx.status, ctx.context?.event)) ctx.shouldKeep = true;
      }
    });
    const { logger } = middleware;
    const scoped = requestLogger(logger);
    context.set("log", scoped);
    if (middleware.skipped) return next();
    const service = getServiceForPath(rawPath, routes);
    logSafely(() => logger.set({ ...(service && { service }), ...(trace && { traceId: trace.traceId }) }));

    try {
      await next();
    } catch (error) {
      scoped.error(error);
      await middleware.finish({ status: 500 }).catch(reportLoggingFailure);
      throw error;
    }

    const response = context.res;
    const route = logger.getContext().route ?? matchedPath;
    if (route && route !== "*" && route !== "/*") logSafely(() => logger.set({ path: route, route }));
    if (context.error && response.status >= 500) scoped.error(context.error);
    try {
      const updated = await middleware.finishResponse(response);
      if (updated !== response) context.res = updated;
    } catch {
      reportLoggingFailure();
    }
  };
}

function honoWaitUntil(context: Context) {
  try {
    const execution = context.executionCtx;
    return execution?.waitUntil.bind(execution);
  } catch {
    return undefined;
  }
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
export function honoLogIngestionMiddleware(options: { maxPayloadBytes?: number } = {}): MiddlewareHandler {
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
        (body) => BrowserLogBatchSchema.safeParse(body),
        () => {
          throw new HTTPException(400, { message: "Invalid JSON body" });
        }
      );
      if (!result.success) {
        throw new HTTPException(422, { message: "Invalid log batch" });
      }

      for (const payload of result.data) {
        if (isLevelEnabled(payload.event.level, "warn")) emitClientLog(payload);
      }

      return c.body(null, 204);
    })
  );
}

function emitClientLog(payload: BrowserLogPayload) {
  const { timestamp, ...event } = payload.event;
  logSafely(() =>
    createLogger({
      client: { ...event, clientTimestamp: timestamp },
      source: "client"
    }).emit({ _forceKeep: true })
  );
}
