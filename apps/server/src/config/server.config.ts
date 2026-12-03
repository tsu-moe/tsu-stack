import { ENV } from "varlock/env";

import { LOG_SERVICES, REQUEST_LOG_SAMPLING } from "@tsu-stack/logger/server";

export const serverConfig = {
  basePath: new URL(ENV.VITE_SERVER_URL).pathname as `/${string}`,
  maxRequestBodyBytes: 1024 * 1024,
  logging: {
    env: {
      environment: process.env.NODE_ENV ?? "development",
      service: LOG_SERVICES.SERVER,
      version: process.env.SOURCE_COMMIT?.trim() ? process.env.SOURCE_COMMIT : "unknown"
    },
    sampling: REQUEST_LOG_SAMPLING
  }
};
