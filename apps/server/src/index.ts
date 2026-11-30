import { initLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { createHttpApp } from "#@/http/app";

initLogger(serverConfig.logging);

export const { app, openApiHandler, rpcHandler } = createHttpApp();
