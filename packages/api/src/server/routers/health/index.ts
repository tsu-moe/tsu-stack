import process from "node:process";

import { openapi } from "@orpc/openapi";
import { z } from "zod";

import { HealthChecksSchema, HealthLiveOutputSchema, HealthReadyOutputSchema } from "@tsu-stack/core/health";
import { ENV_SERVER } from "@tsu-stack/env/server";

import { publicProcedure } from "#@/server/procedures/factory";
import { checkReadiness } from "#@/server/routers/health/lib/check-readiness";

function buildBaseHealth() {
  return {
    buildSha: ENV_SERVER.SOURCE_COMMIT,
    environment: ENV_SERVER.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeMs: Math.floor(process.uptime() * 1000),
    url: ENV_SERVER.VITE_SERVER_URL
  };
}

export const healthRouter = {
  live: publicProcedure
    .meta(
      openapi({
        description: "Check if the server is alive",
        method: "GET",
        operationId: "health.live",
        summary: "Check server liveness",
        tags: ["Health"],
        spec: (spec) => {
          return { ...spec, security: [] };
        }
      })
    )
    .errors({})
    .output(HealthLiveOutputSchema)
    .handler(() => {
      return { status: "healthy", ...buildBaseHealth() };
    }),
  ready: publicProcedure
    .meta(
      openapi({
        description: "Check if the server is ready to handle requests and connect to external services",
        method: "GET",
        operationId: "health.ready",
        summary: "Check service readiness",
        tags: ["Health"],
        spec: (spec) => {
          return { ...spec, security: [] };
        }
      })
    )
    .errors({
      SERVICE_UNAVAILABLE: {
        data: z.object({
          checks: HealthChecksSchema
        }),
        description: "One or more services are unhealthy"
      }
    })
    .output(HealthReadyOutputSchema)
    .handler(async ({ errors }) => {
      const checks = await checkReadiness();
      const allHealthy = Object.values(checks).every((r) => r.status === "healthy");

      if (!allHealthy) {
        throw errors.SERVICE_UNAVAILABLE({ data: { checks } });
      }

      return {
        status: "healthy" as const,
        ...buildBaseHealth(),
        checks
      };
    })
};
