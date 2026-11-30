import { hostname } from "node:os";

import { type ErrorHandler, type Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { type ContentfulStatusCode } from "hono/utils/http-status";

import { ENV_SERVER } from "@tsu-stack/env/server/env";
import { REQUEST_ID_HEADER } from "@tsu-stack/logger";
import { createLogger, isEvlogError, parseError } from "@tsu-stack/logger/server";
import { honoLoggerMiddleware } from "@tsu-stack/logger/server/hono";

import { clientIpMiddleware } from "#@/http/libs/client-ip.lib";
import { type ServerAppEnv } from "#@/http/types/server-app.type";

export function registerRequestMiddleware(app: Hono<ServerAppEnv>) {
  const serverHostname = hostname();

  app.use(
    "/*",
    secureHeaders({
      referrerPolicy: "strict-origin-when-cross-origin",
      strictTransportSecurity: ENV_SERVER.VITE_SERVER_URL.startsWith("https:")
    })
  );

  app.use(
    "/*",
    cors({
      allowHeaders: ["Content-Type", "Authorization", REQUEST_ID_HEADER, "X-Evlog-Source"],
      allowMethods: ["GET", "POST", "OPTIONS"],
      credentials: true,
      exposeHeaders: [REQUEST_ID_HEADER],
      origin: [new URL(ENV_SERVER.VITE_WEB_URL).origin]
    })
  );

  app.use("/*", clientIpMiddleware(ENV_SERVER.BETTER_AUTH_TRUSTED_PROXIES));

  const formCsrf = csrf({
    origin: [new URL(ENV_SERVER.VITE_WEB_URL).origin, new URL(ENV_SERVER.VITE_SERVER_URL).origin]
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
  if (!c.get("log") && !(error instanceof HTTPException && error.status < 500)) {
    const logger = createLogger();
    logger.error(error);
    logger.outcome("http.request.failed");
    logger.emit();
  }

  if (!(error instanceof HTTPException) && !isEvlogError(error)) {
    return c.json({ message: "Internal Server Error" }, 500);
  }

  const parsed = parseError(error);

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
