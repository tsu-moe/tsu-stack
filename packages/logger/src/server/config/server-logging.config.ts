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

const AUTH_REQUEST_URL = /^(Invalid (?:origin|callbackURL|redirectURL|errorCallbackURL|newUserCallbackURL)): [\s\S]*$/u;

function redactDatabaseParameters(error: unknown) {
  // Drizzle duplicates bound values in the exception message and the stack header.
  for (let depth = 0; depth < 4 && error && typeof error === "object"; depth++) {
    const diagnostic = error as { name?: unknown; message?: unknown; stack?: unknown; cause?: unknown };
    const { name, message, stack } = diagnostic;
    if (name === "DrizzleQueryError" && typeof message === "string") {
      const offset = message.indexOf("\nparams: ");
      if (offset !== -1) {
        const safeMessage = message.slice(0, offset) + "\nparams: [REDACTED]";
        diagnostic.message = safeMessage;
        if (typeof stack === "string") diagnostic.stack = stack.replace(message, () => safeMessage);
      }
    }
    error = diagnostic.cause;
  }
}

export const DEFAULT_SERVER_LOGGER_CONFIG = {
  env: {
    service: LOG_SERVICES.DEFAULT
  },
  redact: {
    ...DIAGNOSTIC_REDACTION,
    paths: DEFAULT_REDACT_PATHS,
    transform(event) {
      if (event.operation === "auth.handle" && typeof event.message === "string") {
        event.message = event.message.replace(AUTH_REQUEST_URL, "$1");
      }
      redactDatabaseParameters(event.error);
    }
  }
} satisfies LoggerConfig;
