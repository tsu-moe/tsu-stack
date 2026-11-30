import { join } from "node:path/posix";

import { serverConfig } from "#@/config/server.config";

export const rpcBasePath = join(serverConfig.basePath, "rpc") as `/${string}`;
export const livenessPaths = new Set([join(serverConfig.basePath, "health/live"), join(rpcBasePath, "health/live")]);
