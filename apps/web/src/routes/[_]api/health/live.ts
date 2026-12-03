import process from "node:process";

import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start/server-only";
import { ENV } from "varlock/env";

import { HealthLiveOutputSchema } from "@tsu-stack/core/health";

export const Route = createFileRoute("/_api/health/live")({
  server: {
    handlers: {
      GET: () => {
        const body = HealthLiveOutputSchema.parse({
          buildSha: process.env.SOURCE_COMMIT === "" ? "unknown" : (process.env.SOURCE_COMMIT ?? "unknown"),
          environment: process.env.NODE_ENV ?? "development",
          status: "healthy",
          timestamp: new Date().toISOString(),
          uptimeMs: Math.floor(process.uptime() * 1000),
          url: ENV.VITE_WEB_URL
        });

        return Response.json(body);
      }
    }
  }
});
