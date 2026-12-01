import { join } from "node:path/posix";

import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import "@tanstack/react-start/server-only";
import { betterAuth } from "better-auth";
import { openAPI } from "better-auth/plugins";

import { createDb } from "@tsu-stack/db";
import * as schema from "@tsu-stack/db/schema";
import { ENV_SERVER } from "@tsu-stack/env/server";

import { authAuditHooks } from "#@/server/libs/auth-audit.lib";
import { authLogger } from "#@/server/libs/auth-logger.lib";
import { type OpenApiEndpoints } from "#@/server/types/openapi.type";
import { SESSION_COOKIE_CACHE_SECONDS } from "#@/shared/constants/session.constant";

export function createAuth() {
  return betterAuth({
    baseURL: new URL(ENV_SERVER.VITE_SERVER_URL).origin,
    basePath: join(new URL(ENV_SERVER.VITE_SERVER_URL).pathname, "auth"),
    trustedOrigins: [new URL(ENV_SERVER.VITE_WEB_URL).origin],
    secret: ENV_SERVER.BETTER_AUTH_SECRET,
    databaseHooks: authAuditHooks,
    logger: authLogger,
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
        joins: true
      },
      ipAddress: {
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

export function generateAuthOpenApiSchema() {
  const { api } = createAuth();
  return (api as typeof api & Pick<OpenApiEndpoints, "generateOpenAPISchema">).generateOpenAPISchema();
}
