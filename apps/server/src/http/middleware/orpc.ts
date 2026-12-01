import { createMiddleware } from "hono/factory";

import { createContext } from "@tsu-stack/api/server";
import { createRequestLogger } from "@tsu-stack/logger/server";

import { serverConfig } from "#@/config/server.config";
import { livenessPaths, rpcBasePath } from "#@/http/config/orpc-paths.config";
import { withClientIpHeaders } from "#@/http/libs/client-ip.lib";
import { type ServerAppEnv } from "#@/http/types/server-app.type";
import { type createOrpcHandlers } from "#@/orpc/handlers";

export function createOrpcMiddleware({ openApiHandler, rpcHandler }: ReturnType<typeof createOrpcHandlers>) {
  return createMiddleware<ServerAppEnv>(async (c, next) => {
    const context = await createContext({
      logger: c.get("log") ?? createRequestLogger({ method: c.req.method, requestId: c.get("requestId") }),
      requestHeaders: withClientIpHeaders(c.req.raw.headers, c.get("clientIp")),
      resolveSession: !livenessPaths.has(c.req.path.replace(/\/$/, ""))
    });

    const rpcResult = await rpcHandler.handle(c.req.raw, {
      context,
      prefix: rpcBasePath
    });

    if (rpcResult.matched) {
      return c.newResponse(rpcResult.response.body, rpcResult.response);
    }

    const openApiResult = await openApiHandler.handle(c.req.raw, {
      context,
      prefix: serverConfig.basePath
    });

    if (openApiResult.matched) {
      return c.newResponse(openApiResult.response.body, openApiResult.response);
    }

    await next();
  });
}
