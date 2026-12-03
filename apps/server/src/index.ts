import { migrateDatabase } from "@tsu-stack/db";
import { initLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { createHttpApp } from "#@/http/app";

initLogger(serverConfig.logging);

export const { app, openApiHandler, rpcHandler } = createHttpApp();

if (process.env.IS_BUILD !== "true") void migrateDatabase();
