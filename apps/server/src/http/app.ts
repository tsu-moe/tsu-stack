import { join } from "node:path/posix";

import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import { apiDiscoveryPaths } from "@tsu-stack/api/discovery";
import { ENV_SERVER } from "@tsu-stack/env/server";

import { serverConfig } from "#@/config/server.config";
import { authApp } from "#@/http/auth/index";
import { createOrpcMiddleware } from "#@/http/middleware/orpc";
import { handleRequestError, registerRequestMiddleware } from "#@/http/middleware/request";
import { createOperationsApp } from "#@/http/operations/index";
import { type ServerAppEnv } from "#@/http/types/server-app.type";
import { generateOpenApiSpec } from "#@/orpc/config/openapi-reference.config";
import { createOrpcHandlers } from "#@/orpc/handlers";

export function createHttpApp() {
  const app: Hono<ServerAppEnv> = new Hono<ServerAppEnv>().basePath(serverConfig.basePath);

  registerRequestMiddleware(app);
  app.route("/", createOperationsApp());
  app.use("/*", bodyLimit({ maxSize: serverConfig.maxRequestBodyBytes }));
  app.onError(handleRequestError);
  app.route("/auth", authApp);

  if (ENV_SERVER.ENABLE_OPEN_API_DOCS) {
    app.get(apiDiscoveryPaths.specification, async (c) => c.json(await generateOpenApiSpec()));
    app.use("/health/live", async (c, next) => {
      const path = join(serverConfig.basePath, apiDiscoveryPaths.specification);
      c.header("Link", `<${path}>; rel="service-desc"; type="application/json"`, { append: true });
      await next();
    });
  }

  const handlers = createOrpcHandlers();
  app.use("/*", createOrpcMiddleware(handlers));

  return { app, ...handlers };
}
