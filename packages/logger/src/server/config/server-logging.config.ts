import { auditRedactPreset } from "evlog";

import { type ServerLoggerConfig } from "#@/server/types/server-logger.type";
import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";

/**
 * Shared request sampling for Hono and TanStack Start. Keeps responses with
 * status 400 or above and requests that take at least one second, while
 * sampling out routine info-level events. The request adapters retain named
 * outcomes, and audit records are retained independently.
 *
 * @example
 * ```ts
 * initLogger({ sampling: REQUEST_LOG_SAMPLING });
 * ```
 */
export const REQUEST_LOG_SAMPLING = {
  keep: [{ status: 400 }, { duration: 1000 }],
  rates: {
    info: 0
  }
} satisfies NonNullable<ServerLoggerConfig["sampling"]>;

const DEFAULT_REDACT_PATHS = [
  ...(auditRedactPreset.paths ?? []),
  "BETTER_AUTH_SECRET",
  "DATABASE_URL",
  "confirmPassword",
  "cookies",
  "error.cause",
  "error.data",
  "error.fix",
  "error.internal",
  "error.link",
  "error.message",
  "error.stack",
  "error.statusMessage",
  "error.statusText",
  "error.why",
  "idToken"
  // TODO: Add more if you plan to use more sensitive paths
];

export const DEFAULT_SERVER_LOGGER_CONFIG = {
  env: {
    service: LOG_SERVICES.DEFAULT
  },
  redact: {
    paths: DEFAULT_REDACT_PATHS,
    patterns: [/(?<=\nparams: )[^\n]*/g]
  }
} satisfies ServerLoggerConfig;
