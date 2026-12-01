import { createCsrfMiddleware, createStart } from "@tanstack/react-start";

import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";
import { tanstackStartRequestLoggerMiddleware } from "@tsu-stack/logger/server/tanstack-start";

export const startInstance = createStart(() => {
  return {
    requestMiddleware: [
      createCsrfMiddleware({
        filter: (ctx) => ctx.handlerType === "serverFn",
        origin: new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL).origin
      }),
      tanstackStartRequestLoggerMiddleware({
        excludePaths: ["**/_api/health/**"]
      })
    ]
  };
});
