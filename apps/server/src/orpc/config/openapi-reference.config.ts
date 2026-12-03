import { join } from "node:path/posix";

import { OpenAPIGenerator, type OpenAPIDocument } from "@orpc/openapi";
import { type OpenAPIReferenceHandlerPluginOptions } from "@orpc/openapi/plugins";
import { type Context } from "@orpc/server";
import { ZodToJsonSchemaConverter } from "@orpc/zod";
import { ENV } from "varlock/env";

import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";
import { appRouter } from "@tsu-stack/api/server";
import { createAuth } from "@tsu-stack/auth";

import { serverConfig } from "#@/config/server.config";
import { ERROR_STATUS_MAP } from "#@/orpc/constants/error-status.constant";

const openApiGenerator = new OpenAPIGenerator({
  converters: [new ZodToJsonSchemaConverter()]
});

export function createOpenApiReferenceConfig(): OpenAPIReferenceHandlerPluginOptions<Context, "scalar"> {
  return {
    allow: process.env.ENABLE_OPEN_API_DOCS === "true",
    docsPath: apiDiscoveryPaths.reference,
    docsTitle: "@tsu-stack/server API Documentation",
    provider: "scalar",
    providerConfig: {
      sources: [
        {
          title: "API Reference",
          url: join(serverConfig.basePath, apiDiscoveryPaths.specification)
        },
        {
          title: "Auth API Reference",
          url: join(serverConfig.basePath, "auth", "open-api", "generate-schema")
        }
      ],
      theme: "deepSpace"
    },
    providerScriptUrl: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.76.4",
    spec: generateOpenApiSpec,
    specPath: apiDiscoveryPaths.legacySpecification
  };
}

export async function generateOpenApiSpec(): Promise<OpenAPIDocument<"3.1.1">> {
  const { authCookies } = await createAuth().$context;

  return openApiGenerator.generate(appRouter, {
    version: "3.1.1",
    errorStatusMap: ERROR_STATUS_MAP,
    base: {
      components: {
        securitySchemes: {
          authCookie: {
            description: "Session cookie returned by sign-in. Send it with requests to protected operations.",
            in: "cookie",
            name: authCookies.sessionToken.name,
            type: "apiKey"
          }
        }
      },
      info: {
        description: `HTTP API for [the application](${ENV.VITE_WEB_URL}). Sign in through the authentication endpoints before calling protected operations.`,
        title: "@tsu-stack/server API",
        version: process.env.SOURCE_COMMIT?.trim() ? process.env.SOURCE_COMMIT : "unknown"
      },
      servers: [{ url: ENV.VITE_SERVER_URL }]
    }
  });
}
