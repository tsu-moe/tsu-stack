import { join } from "node:path/posix";

import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import "@tanstack/react-start/server-only";
import { betterAuth } from "better-auth";
import { openAPI } from "better-auth/plugins";

import { createDb } from "@tsu-stack/db";
import * as schema from "@tsu-stack/db/schema";
import { ENV_SERVER } from "@tsu-stack/env/server";
import { createLogger, log } from "@tsu-stack/logger/server";

import { authAuditHooks } from "#@/server/libs/auth-audit.lib";
import { type OpenApiEndpoints } from "#@/server/types/openapi.type";
import { SESSION_COOKIE_CACHE_SECONDS } from "#@/shared/constants/session.constant";

export function createAuth() {
  return betterAuth({
    baseURL: new URL(ENV_SERVER.VITE_SERVER_URL).origin,
    basePath: join(new URL(ENV_SERVER.VITE_SERVER_URL).pathname, "auth"),
    trustedOrigins: [new URL(ENV_SERVER.VITE_WEB_URL).origin],
    secret: ENV_SERVER.BETTER_AUTH_SECRET,
    databaseHooks: authAuditHooks,
    logger: {
      level: "warn",
      log(level, _message, ...args) {
        if (level === "warn") log.warn({ event: "auth.provider.warned" });
        if (level !== "error") return;

        const error = args.find((arg) => arg instanceof Error);
        if (!error) {
          log.error({ event: "auth.provider.failed" });
          return;
        }

        const logger = createLogger({ operation: "auth.handle" });
        logger.error(error);
        logger.outcome("auth.provider.failed");
        logger.emit();
      }
    },
    database: drizzleAdapter(createDb(), {
      provider: "sqlite",
      schema
    }),

    session: {
      cookieCache: {
        enabled: true,
        maxAge: SESSION_COOKIE_CACHE_SECONDS
      }
    },

    emailAndPassword: {
      enabled: true
    },

    advanced: {
      defaultCookieAttributes: {
        sameSite: "lax"
      },
      database: {
        // https://www.better-auth.com/docs/adapters/drizzle#joins
        joins: true
      },
      ipAddress: {
        // The Worker validates Cloudflare's ingress header before setting this private value.
        ipAddressHeaders: ["x-tsu-client-ip"]
      }
    },

    plugins: [
      openAPI({
        theme: "deepSpace"
      })
    ],

    telemetry: {
      enabled: false
    }
  });
}

// Better Auth exposes this endpoint at runtime, but currently omits it from the
// inferred `auth.api` type: https://github.com/better-auth/better-auth/issues/8688
export function generateAuthOpenApiSchema() {
  const { api } = createAuth();
  return (api as typeof api & Pick<OpenApiEndpoints, "generateOpenAPISchema">).generateOpenAPISchema();
}
