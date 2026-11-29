import { createCsrfMiddleware, createStart } from "@tanstack/react-start";

import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web/env.isomorphic";
import { LOG_SERVICES, REQUEST_LOG_SAMPLING, initLogger } from "@tsu-stack/logger/server";
import { tanstackStartRequestLoggerMiddleware } from "@tsu-stack/logger/server/tanstack-start/middleware";

// We load it in vite.config.ts because they are originally from ENV_WEB_SERVER variables
declare const __BUILD_SOURCE_COMMIT__: string;
declare const __BUILD_NODE_ENV__: string;

initLogger({
  env: {
    environment: __BUILD_NODE_ENV__,
    service: LOG_SERVICES.WEB_SERVER,
    version: __BUILD_SOURCE_COMMIT__
  },
  sampling: REQUEST_LOG_SAMPLING
});

export const startInstance = createStart(() => {
  return {
    requestMiddleware: [
      createCsrfMiddleware({
        filter: (ctx) => ctx.handlerType === "serverFn",
        origin: new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL).origin
      }),
      tanstackStartRequestLoggerMiddleware({
        context: {
          environment: __BUILD_NODE_ENV__,
          version: __BUILD_SOURCE_COMMIT__
        },
        excludePaths: ["**/_api/health/**"]
      })
    ]
  };
});
