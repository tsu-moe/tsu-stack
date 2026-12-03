import { ENV } from "varlock/env";

import { LOG_SERVICES, REQUEST_LOG_SAMPLING } from "@tsu-stack/logger/server";

export const serverConfig = {
  basePath: new URL(ENV.VITE_SERVER_URL).pathname as `/${string}`,
  port: 5000,
  maxRequestBodyBytes: 1024 * 1024,
  logging: {
    env: {
      environment: ENV.NODE_ENV,
      service: LOG_SERVICES.SERVER,
      version: ENV.SOURCE_COMMIT?.length ? ENV.SOURCE_COMMIT : "unknown"
    },
    sampling: REQUEST_LOG_SAMPLING
  }
};
