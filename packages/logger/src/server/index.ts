import { defu } from "defu";
import {
  audit as recordAudit,
  createError as createEvlogError,
  createLogger as createEvlogLogger,
  createRequestLogger as createEvlogRequestLogger,
  EvlogError,
  initLogger as initEvlogLogger,
  type LoggerConfig,
  log as evlog,
  parseError as parseEvlogError
} from "evlog";

import { DEFAULT_SERVER_LOGGER_CONFIG } from "#@/server/config/server-logging.config";
import { devConsole } from "#@/server/libs/dev-console.lib";
import {
  logSafely,
  normalizeAudit,
  standaloneLogger,
  type AuditInput,
  type LogFields
} from "#@/server/libs/evlog-request.lib";
import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";

export { REQUEST_LOG_SAMPLING } from "#@/server/config/server-logging.config";
export type { RequestLogger } from "#@/server/libs/evlog-request.lib";

let isInitialized = false;

/**
 * Initializes server-side evlog once. Call from the server entry point before
 * handling requests or starting jobs. Default settings supply redaction and a
 * fallback service name. Use a stable service name and a build version to identify events.
 *
 * @example
 * ```ts
 * import { LOG_SERVICES, initLogger } from "@tsu-stack/logger/server";
 *
 * initLogger({
 *   env: {
 *     environment: "production",
 *     service: LOG_SERVICES.WEB_SERVER,
 *     version: process.env.SOURCE_COMMIT,
 *   },
 * });
 * ```
 */
export function initLogger(config: LoggerConfig = {}) {
  if (isInitialized) {
    return;
  }

  const loggerConfig = defu(config, DEFAULT_SERVER_LOGGER_CONFIG) as LoggerConfig;
  if (loggerConfig.env?.environment === "development" && loggerConfig.pretty !== false && !loggerConfig.silent) {
    loggerConfig.silent = true;
    loggerConfig.plugins = [...(loggerConfig.plugins ?? []), devConsole];
  }
  initEvlogLogger(loggerConfig);
  isInitialized = true;
}

/**
 * Stable service names for server logging.
 *
 * @example
 * ```ts
 * import { LOG_SERVICES } from "@tsu-stack/logger/server";
 *
 * initLogger({
 *   env: {
 *     service: LOG_SERVICES.WEB_SERVER,
 *   },
 * });
 * ```
 */
export { LOG_SERVICES };

/**
 * Writes a standalone audit event. Use it for committed business or security
 * actions in hooks, background jobs, or independent batch items. Supply an
 * actor from verified identity and a stable target ID. Use `correlationId` to
 * relate the audit to its original request. Returns `null` if no record is emitted.
 *
 * @example
 * ```ts
 * audit({
 *   action: "user.create",
 *   actor: { type: "system", id: "account-provisioner" },
 *   target: { type: "user", id: userId },
 *   outcome: "success",
 *   correlationId: requestId
 * });
 * ```
 */
export function audit(input: AuditInput) {
  return logSafely(() => recordAudit(normalizeAudit(input))) ?? null;
}

/**
 * Creates a wide-event logger for jobs, scripts, or work that outlives a
 * request. Add context during the operation, record its terminal outcome, and
 * call `emit()` once when the result is known.
 *
 * @example
 * ```ts
 * import { createLogger } from "@tsu-stack/logger/server";
 *
 * const logger = createLogger({ operation: "user.sync" });
 * logger.outcome("user.synced", { users: { processed: 42 } });
 * logger.emit();
 * ```
 */
export function createLogger(fields?: LogFields) {
  return standaloneLogger(createEvlogLogger(), fields);
}

/**
 * Creates a wide-event logger for a request boundary without framework
 * logging middleware. Supply request fields and call `emit()` when the
 * operation completes. Use the middleware-provided logger in ordinary routes.
 *
 * @example
 * ```ts
 * import { createRequestLogger } from "@tsu-stack/logger/server";
 *
 * const logger = createRequestLogger({ method: "GET", path: "/jobs" });
 * logger.outcome("job.listed");
 * logger.emit();
 * ```
 */
export function createRequestLogger(options?: Parameters<typeof createEvlogRequestLogger>[0]) {
  return standaloneLogger(createEvlogRequestLogger(options));
}

/**
 * Emits a standalone server event immediately. Use for a one-off process
 * diagnostic, such as a provider degrading outside a request. Use request
 * context for diagnostics that belong to an existing wide event.
 *
 * @example
 * ```ts
 * import { log } from "@tsu-stack/logger/server";
 *
 * log.warn({ event: "storage.provider.degraded", retryable: true });
 * ```
 */
export const log = evlog;

/**
 * Creates a structured error with a message, HTTP status, and optional context.
 * Use for intentional failures that an error boundary can map to a response.
 * Supply client-facing fields suitable for disclosure.
 *
 * @example
 * ```ts
 * import { createError } from "@tsu-stack/logger/server";
 *
 * throw createError({
 *   message: "Checkout failed",
 *   status: 402,
 *   why: "Card declined by issuer",
 *   fix: "Try a different payment method",
 * });
 * ```
 */
export const createError = createEvlogError;

/**
 * Narrows an unknown value to an evlog error. Use at an HTTP error boundary
 * to select a response for an intentional failure. Expose only the public
 * fields that the handler has approved.
 *
 * @example
 * ```ts
 * if (isEvlogError(error)) {
 *   const { message, status } = parseError(error);
 *   return Response.json({ message }, { status });
 * }
 * ```
 */
export const isEvlogError = (error: unknown): error is EvlogError => EvlogError.isEvlogError(error);

/**
 * Normalizes an unknown thrown value into structured error fields. Use it to
 * classify a failure for logs or to serialize selected fields from a known
 * public error. Use a generic response message for unexpected failures.
 *
 * @example
 * ```ts
 * import { parseError } from "@tsu-stack/logger/server";
 *
 * const { code, status } = parseError(error);
 * logger.set({ failure: { code, status } });
 * ```
 */
export const parseError = parseEvlogError;
