import { Hono } from "hono";

import { honoLogIngestionMiddleware } from "@tsu-stack/logger/server/hono";

import { fixedWindowRateLimit } from "#@/http/libs/rate-limit.lib";
import {
  LOG_INGESTION_REQUESTS_PER_WINDOW,
  OPERATIONAL_RATE_LIMIT_WINDOW_MS,
  READINESS_REQUESTS_PER_WINDOW
} from "#@/http/operations/constants/rate-limits.constant";
import { type ServerAppEnv } from "#@/http/types/server-app.type";

export function createOperationsApp() {
  const app = new Hono<ServerAppEnv>();

  app.post(
    "/_logs/ingest",
    fixedWindowRateLimit({
      limit: LOG_INGESTION_REQUESTS_PER_WINDOW,
      windowMs: OPERATIONAL_RATE_LIMIT_WINDOW_MS
    }),
    honoLogIngestionMiddleware()
  );

  const readinessRateLimit = fixedWindowRateLimit({
    limit: READINESS_REQUESTS_PER_WINDOW,
    windowMs: OPERATIONAL_RATE_LIMIT_WINDOW_MS
  });
  app.use("/health/ready", readinessRateLimit);
  app.use("/rpc/health/ready", readinessRateLimit);

  return app;
}
