import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import { serverConfig } from "#@/config/server.config";
import { authApp } from "#@/http/auth/index";
import { createOrpcMiddleware } from "#@/http/middleware/orpc";
import { handleRequestError, registerRequestMiddleware } from "#@/http/middleware/request";
import { createOperationsApp } from "#@/http/operations/index";
import { type ServerAppEnv } from "#@/http/types/server-app.type";
import { createOrpcHandlers } from "#@/orpc/handlers";

export function createHttpApp() {
  const app: Hono<ServerAppEnv> = new Hono<ServerAppEnv>().basePath(serverConfig.basePath);

  registerRequestMiddleware(app);
  app.route("/", createOperationsApp());
  app.use("/*", bodyLimit({ maxSize: serverConfig.maxRequestBodyBytes }));
  app.onError(handleRequestError);
  app.route("/auth", authApp);

  const handlers = createOrpcHandlers();
  app.use("/*", createOrpcMiddleware(handlers));

  return { app, ...handlers };
}
