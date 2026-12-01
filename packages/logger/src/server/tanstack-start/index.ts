import { createMiddleware, getGlobalStartContext } from "@tanstack/react-start";
import { getResponseStatus, setResponseHeader } from "@tanstack/react-start/server";
import { createRequestLogger } from "evlog";

import { readTraceContext, REQUEST_ID_HEADER, resolveRequestId, type RequestIdOptions } from "#@/index";
import {
  keepRequestOutcome,
  logSafely,
  requestLogger,
  type LogFields,
  type RequestLogger
} from "#@/server/libs/evlog-request.lib";

type LoggerMiddlewareOptions = {
  context?: LogFields;
  requestIdOptions?: RequestIdOptions;
  excludePaths?: string[];
};

declare module "@tanstack/react-start" {
  // @ts-expect-error - module augmentation to add our custom RouterAppContext to TanStack Router's createRouter generic
  type Register = {
    requestMiddleware: readonly [ReturnType<typeof tanstackStartRequestLoggerMiddleware>];
  };
}

function requestErrorStatus(error: unknown) {
  if (error instanceof Response) return error.status;
  const responseStatus = getResponseStatus();
  if (responseStatus >= 400) return responseStatus;
  if (typeof error !== "object" || error === null) return 500;

  const code = ("status" in error ? error.status : undefined) ?? ("statusCode" in error ? error.statusCode : undefined);
  const status = typeof code === "string" || typeof code === "number" ? Number(code) : 500;
  return Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
}

/**
 * Installs a logger in TanStack Start request middleware, including server
 * functions. Use when route handlers and SSR calls should share one event.
 * The middleware supplies `context.logger`, emits the request event, and echoes
 * the validated request ID. `excludePaths` skips emission for matching paths.
 *
 * @example
 * ```ts
 * import { createStart } from "@tanstack/react-start";
 * import { tanstackStartRequestLoggerMiddleware } from "@tsu-stack/logger/server/tanstack-start";
 *
 * export const startInstance = createStart(() => ({
 *   requestMiddleware: [tanstackStartRequestLoggerMiddleware({ excludePaths: ["/health"] })],
 * }));
 * ```
 */
export function tanstackStartRequestLoggerMiddleware(options: LoggerMiddlewareOptions = {}) {
  const headerName = options.requestIdOptions?.headerName ?? REQUEST_ID_HEADER;
  const exclusions = options.excludePaths?.map((pattern) => {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^${escaped.replace(/\*\*|\*/g, (token) => (token === "**" ? ".*" : "[^/]*"))}$`);
  });

  return createMiddleware({ type: "request" }).server(async ({ next, request, handlerType }) => {
    const requestId = resolveRequestId(request.headers, options.requestIdOptions);
    const trace = readTraceContext(request.headers);
    setResponseHeader(headerName, requestId);
    const { hostname, pathname: path } = new URL(request.url);
    const { method } = request;
    const logger = createRequestLogger({ method, requestId });
    const scopedLogger = requestLogger(logger);
    const shouldEmit = !exclusions?.some((pattern) => pattern.test(path));
    const operation = handlerType === "serverFn" ? "web.call-server-function" : "web.handle-request";
    logSafely(() => logger.set({ hostname, operation, ...options.context, ...(trace && { traceId: trace.traceId }) }));

    const emit = (status: number) => {
      if (shouldEmit) {
        logSafely(() =>
          logger.emit({
            status,
            ...(keepRequestOutcome(status, logger.getContext().event) && { _forceKeep: true })
          })
        );
      }
    };

    let result: Awaited<ReturnType<typeof next>>;
    try {
      result = await next({ context: { logger: scopedLogger, requestId, request: { hostname, method, path } } });
    } catch (error) {
      const status = requestErrorStatus(error);
      if (shouldEmit && status >= 500) scopedLogger.error(error);
      emit(status);
      throw error;
    }

    const { response } = result;
    emit(response.status);
    if (response.headers.get(headerName) === requestId) return result;

    const headers = new Headers(response.headers);
    headers.set(headerName, requestId);
    return {
      ...result,
      response: new Response(response.body, { headers, status: response.status, statusText: response.statusText })
    };
  });
}

/**
 * Returns the current logger from TanStack Start request context.
 * Use in a server function or server-only helper that needs to enrich the
 * current event. Register `tanstackStartRequestLoggerMiddleware` first.
 *
 * @throws If called outside a request with the logging middleware installed.
 *
 * @example
 * ```ts
 * const logger = getTanstackStartRequestLogger();
 * logger.set({ operation: "report.read" });
 * ```
 */
export function getTanstackStartRequestLogger() {
  const context = getGlobalStartContext() as { logger?: RequestLogger } | undefined;
  if (!context?.logger) {
    throw new Error("TanStack Start request logger is unavailable");
  }
  return context.logger;
}
