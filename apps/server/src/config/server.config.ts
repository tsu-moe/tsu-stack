import { ENV_SERVER } from "@tsu-stack/env/server/env";
import { LOG_SERVICES, REQUEST_LOG_SAMPLING } from "@tsu-stack/logger/server";

export const serverConfig = {
  basePath: new URL(ENV_SERVER.VITE_SERVER_URL).pathname as `/${string}`,
  port: 5000,
  maxRequestBodyBytes: 1024 * 1024,
  logging: {
    env: {
      environment: ENV_SERVER.NODE_ENV,
      service: LOG_SERVICES.SERVER,
      version: ENV_SERVER.SOURCE_COMMIT
    },
    sampling: REQUEST_LOG_SAMPLING
  }
};
