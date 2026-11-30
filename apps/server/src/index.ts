import { migrateDatabase } from "@tsu-stack/db";
import { ENV_SERVER } from "@tsu-stack/env/server";
import { initLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { createHttpApp } from "#@/http/app";

initLogger(serverConfig.logging);

export const { app, openApiHandler, rpcHandler } = createHttpApp();

if (!ENV_SERVER.IS_BUILD) void migrateDatabase();
