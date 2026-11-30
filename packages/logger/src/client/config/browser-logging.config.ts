import { type ClientLoggerConfig } from "#@/client/types/browser-logger.type";
import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";

export const DEFAULT_CLIENT_LOGGER_CONFIG = {
  service: LOG_SERVICES.DEFAULT
} satisfies ClientLoggerConfig;
