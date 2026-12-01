import { auditRedactPreset, type LoggerConfig } from "evlog";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import { DIAGNOSTIC_REDACTION } from "#@/shared/lib/diagnostic-redaction.lib";

/**
 * Shared request sampling for Hono and TanStack Start. Keeps responses with
 * status 500 or above and requests that take at least one second, while
 * sampling out routine info-level events. The request adapters retain named
 * outcomes, and audit records are retained independently.
 *
 * @example
 * ```ts
 * initLogger({ sampling: REQUEST_LOG_SAMPLING });
 * ```
 */
export const REQUEST_LOG_SAMPLING = {
  keep: [{ status: 500 }, { duration: 1000 }],
  rates: {
    info: 0
  }
} satisfies NonNullable<LoggerConfig["sampling"]>;

const DEFAULT_REDACT_PATHS = [
  ...(auditRedactPreset.paths ?? []),
  "BETTER_AUTH_SECRET",
  "DATABASE_URL",
  "body",
  "confirmPassword",
  "cookies",
  "error.**.data",
  "error.**.internal",
  "error.data",
  "error.internal",
  "headers",
  "idToken",
  "requestBody",
  "responseBody",
  "session",
  "traceparent",
  "tracestate"
];

export const DEFAULT_SERVER_LOGGER_CONFIG = {
  env: {
    service: LOG_SERVICES.DEFAULT
  },
  redact: {
    ...DIAGNOSTIC_REDACTION,
    paths: DEFAULT_REDACT_PATHS
  }
} satisfies LoggerConfig;
