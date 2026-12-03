import { hostname } from "node:os";

import { type ErrorHandler, type Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { type ContentfulStatusCode } from "hono/utils/http-status";
import { ENV } from "varlock/env";

import { readTraceContext, REQUEST_ID_HEADER, resolveRequestId, TRACEPARENT_HEADER } from "@tsu-stack/logger";
import { createRequestLogger, isEvlogError, parseError } from "@tsu-stack/logger/server";
import { honoLoggerMiddleware } from "@tsu-stack/logger/server/hono";

import { clientIpMiddleware } from "#@/http/libs/client-ip.lib";
import { type ServerAppEnv } from "#@/http/types/server-app.type";
import { TrustedProxiesSchema } from "#@/http/types/trusted-proxies.type";

export function registerRequestMiddleware(app: Hono<ServerAppEnv>) {
  const serverHostname = hostname();

  app.use(
    "/*",
    secureHeaders({
      referrerPolicy: "strict-origin-when-cross-origin",
      strictTransportSecurity: ENV.VITE_SERVER_URL.startsWith("https:")
    })
  );

  app.use(
    "/*",
    cors({
      allowHeaders: [
        "Content-Type",
        "Authorization",
        REQUEST_ID_HEADER,
        TRACEPARENT_HEADER,
        "tracestate",
        "X-Evlog-Source"
      ],
      allowMethods: ["GET", "POST", "OPTIONS"],
      credentials: true,
      exposeHeaders: [REQUEST_ID_HEADER],
      origin: [new URL(ENV.VITE_WEB_URL).origin]
    })
  );

  app.use("/*", clientIpMiddleware(TrustedProxiesSchema.parse(ENV.BETTER_AUTH_TRUSTED_PROXIES)));

  const formCsrf = csrf({
    origin: [new URL(ENV.VITE_WEB_URL).origin, new URL(ENV.VITE_SERVER_URL).origin]
  });

  app.use("/*", (c, next) => {
    const shouldSkipFormCsrf =
      !c.req.header("origin") && !c.req.header("sec-fetch-site") && !c.req.header("content-type");
    return shouldSkipFormCsrf ? next() : formCsrf(c, next);
  });

  app.use(
    "/*",
    honoLoggerMiddleware({
      exclude: ["**/health/**", "**/_logs/ingest"],
      enrich: (ctx) => {
        ctx.event.hostname = serverHostname;
      }
    })
  );
}

export const handleRequestError: ErrorHandler<ServerAppEnv> = (error, c) => {
  const knownError = error instanceof HTTPException || isEvlogError(error);
  const parsed = knownError ? parseError(error) : undefined;
  if (!c.get("log") && !c.req.path.endsWith("/_logs/ingest") && (!parsed || parsed.status >= 500)) {
    const requestId = c.get("requestId") ?? resolveRequestId(c.req.raw.headers);
    c.header(REQUEST_ID_HEADER, requestId);
    const logger = createRequestLogger({ requestId, method: c.req.method, operation: "http.handle-request" });
    const trace = readTraceContext(c.req.raw.headers);
    if (trace) logger.set({ traceId: trace.traceId });
    logger.error(error);
    logger.outcome("http.request.failed");
    logger.emit();
  }

  if (!parsed || parsed.status >= 500) {
    return c.json({ message: "Internal Server Error" }, (parsed?.status ?? 500) as ContentfulStatusCode);
  }

  return c.json(
    {
      message: parsed.message,
      ...(parsed.code ? { code: parsed.code } : {}),
      ...(parsed.why ? { why: parsed.why } : {}),
      ...(parsed.fix ? { fix: parsed.fix } : {}),
      ...(parsed.link ? { link: parsed.link } : {})
    },
    parsed.status as ContentfulStatusCode
  );
};
