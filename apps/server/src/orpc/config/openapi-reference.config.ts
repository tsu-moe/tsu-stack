import { join } from "node:path/posix";

import { OpenAPIGenerator } from "@orpc/openapi";
import { type OpenAPIReferenceHandlerPluginOptions } from "@orpc/openapi/plugins";
import { type Context } from "@orpc/server";
import { ZodToJsonSchemaConverter } from "@orpc/zod";

import { appRouter } from "@tsu-stack/api/server";
import { createAuth } from "@tsu-stack/auth";
import { ENV_SERVER } from "@tsu-stack/env/server";

import { serverConfig } from "#@/config/server.config";
import { ERROR_STATUS_MAP } from "#@/orpc/constants/error-status.constant";

export function createOpenApiReferenceConfig(): OpenAPIReferenceHandlerPluginOptions<Context, "scalar"> {
  const openApiGenerator = new OpenAPIGenerator({
    converters: [new ZodToJsonSchemaConverter()]
  });

  return {
    allow: ENV_SERVER.ENABLE_OPEN_API_DOCS,
    docsPath: "/docs",
    docsTitle: "@tsu-stack/server API Documentation",
    provider: "scalar",
    providerConfig: {
      sources: [
        {
          title: "API Reference",
          url: join(serverConfig.basePath, "docs", "spec.json")
        },
        {
          title: "Auth API Reference",
          url: join(serverConfig.basePath, "auth", "open-api", "generate-schema")
        }
      ],
      theme: "deepSpace"
    },
    providerScriptUrl: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.76.4",
    spec: async () => {
      const { authCookies } = await createAuth().$context;

      return openApiGenerator.generate(appRouter, {
        version: "3.1.1",
        errorStatusMap: ERROR_STATUS_MAP,
        base: {
          components: {
            securitySchemes: {
              authCookie: {
                description: `**(optional)** Session cookie from signing-in, required for protected endpoints [View Auth Reference](${ENV_SERVER.VITE_SERVER_URL}/docs#auth-api-reference)`,
                in: "cookie",
                name: authCookies.sessionToken.name,
                type: "apiKey"
              }
            }
          },
          info: {
            description: `This is the API for @tsu-stack/server.\n## Usage\nFor authentication, you can sign in via the \`/sign-in\` endpoint in [the Auth Reference](${ENV_SERVER.VITE_SERVER_URL}/docs#auth-api-reference). Include the session cookie in subsequent requests to access protected endpoints.\n## Resources\n - [Official Website](${ENV_SERVER.VITE_WEB_URL})\n - [Auth API Reference](${ENV_SERVER.VITE_SERVER_URL}/docs#auth-api-reference)`,
            title: "@tsu-stack/server API",
            version: ENV_SERVER.SOURCE_COMMIT
          },
          servers: [
            {
              description: "Primary API Server",
              url: ENV_SERVER.VITE_SERVER_URL
            }
          ]
        }
      });
    },
    specPath: "/docs/spec.json"
  };
}
