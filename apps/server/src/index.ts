import { serve } from "@hono/node-server";

import { migrateDatabase } from "@tsu-stack/db";
import { ENV_SERVER } from "@tsu-stack/env/server/env";
import { createLogger, initLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { createHttpApp } from "#@/http/app";

initLogger(serverConfig.logging);

export const { app, openApiHandler, rpcHandler } = createHttpApp();

async function startServer() {
  await migrateDatabase();

  serve({ fetch: app.fetch, port: serverConfig.port }, ({ port }) => {
    const logger = createLogger();
    logger.outcome("server.started", { url: `http://localhost:${port}${serverConfig.basePath}` });
    logger.emit();
  });
}

if (!ENV_SERVER.IS_BUILD) void startServer();
