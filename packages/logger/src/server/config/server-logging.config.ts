import { auditRedactPreset, type LoggerConfig } from "evlog";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import { sanitizeError } from "#@/shared/lib/diagnostics.lib";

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
    transform(event) {
      const { error } = event;
      if (!error || typeof error !== "object" || !("message" in error || "stack" in error)) return;

      const cause =
        "cause" in error && error.cause && typeof error.cause === "object" ? sanitizeError(error.cause) : undefined;
      event.error = { ...sanitizeError(error), cause };
      event.event ??=
        typeof event.operation === "string" ? event.operation + ".failed" : "application.unexpected.failed";
    },
    paths: DEFAULT_REDACT_PATHS,
    builtins: [
      "secrets",
      "email",
      "phone",
      "ipv4",
      "creditCard",
      "jwt",
      "bearer",
      "urlPassword",
      "apiKeys",
      "privateKey"
    ]
  }
} satisfies LoggerConfig;
