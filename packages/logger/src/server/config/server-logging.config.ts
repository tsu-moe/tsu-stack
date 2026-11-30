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
  "error.statusMessage",
  "error.statusText",
  "error.why",
  "idToken"
];

export const DEFAULT_SERVER_LOGGER_CONFIG = {
  env: {
    service: LOG_SERVICES.DEFAULT
  },
  redact: {
    transform({ error }) {
      if (!error || typeof error !== "object" || !("stack" in error) || typeof error.stack !== "string") return;

      const { stack } = error;
      const message = "message" in error && typeof error.message === "string" ? error.message : "";
      const withoutMessage = message ? stack.replaceAll(message, "[REDACTED]") : stack;
      const firstFrame = withoutMessage.search(/^[ \t]*at /m);
      error.stack = firstFrame < 0 ? undefined : withoutMessage.slice(firstFrame);
    },
    paths: DEFAULT_REDACT_PATHS,
    patterns: [/(?<=\nparams: )[^\n]*/g]
  }
} satisfies ServerLoggerConfig;
