import { initLogger as initEvlogLogger, log as evlogLog, type LogLevel } from "evlog";
import { createHttpLogDrain, type HttpLogDrainOptions } from "evlog/http";

import { LOG_SERVICES } from "#@/constants/services";
import { BrowserLogFieldsSchema, BrowserLogPayloadSchema, type BrowserLogInput } from "#@/types";

type ClientLoggerConfig = {
  batchedTransport?: HttpLogDrainOptions;
  console?: boolean;
  enabled?: boolean;
  minLevel?: NonNullable<Parameters<typeof initEvlogLogger>[0]>["minLevel"];
  pretty?: boolean;
  service?: string;
};

const BROWSER_LOG_BATCH_SIZE = 25;
const BROWSER_LOG_MAX_EVENT_BYTES = 2048;
const DEFAULT_CLIENT_LOGGER_CONFIG = {
  service: LOG_SERVICES.DEFAULT
} satisfies ClientLoggerConfig;

let isInitialized = false;
let userId: string | undefined;

function isBrowserRuntime() {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

/**
 * Initializes logging once in the browser. Call during client startup to
 * configure console output and optionally batch events to a Hono ingestion endpoint.
 * An HTTP drain applies the browser batch and event-size limits.
 *
 * @example
 * ```ts
 * import {
 *   LOG_SERVICES,
 *   initLog,
 * } from "@tsu-stack/logger/client";
 * import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web/env.isomorphic";
 *
 * initLog({
 *   batchedTransport: {
 *     drain: {
 *       credentials: "include",
 *       endpoint: `${ENV_WEB_ISOMORPHIC.VITE_SERVER_URL.replace(/\/$/, "")}/_logs/ingest`,
 *     },
 *   },
 *   service: LOG_SERVICES.WEB_CLIENT,
 * });
 * ```
 */
export function initLog(config: ClientLoggerConfig = {}) {
  if (!isBrowserRuntime()) {
    return;
  }

  if (isInitialized) {
    return;
  }

  const transport = config.batchedTransport;
  const batch = transport?.pipeline?.batch;
  const service = BrowserLogPayloadSchema.shape.event.shape.service.safeParse(config.service);
  const queue = transport
    ? createHttpLogDrain({
        ...transport,
        pipeline: {
          ...transport.pipeline,
          batch: {
            intervalMs: batch?.intervalMs ?? 2000,
            size: Math.max(1, Math.min(batch?.size ?? BROWSER_LOG_BATCH_SIZE, BROWSER_LOG_BATCH_SIZE))
          }
        }
      })
    : undefined;
  const encoder = new TextEncoder();

  initEvlogLogger({
    drain:
      queue &&
      ((entry) => {
        if (encoder.encode(JSON.stringify(entry)).byteLength <= BROWSER_LOG_MAX_EVENT_BYTES) {
          queue(entry);
        } else {
          transport?.pipeline?.onDropped?.([entry], undefined, "rejected");
        }
      }),
    enabled: config.enabled,
    env: {
      service: service.data ?? DEFAULT_CLIENT_LOGGER_CONFIG.service
    },
    minLevel: config.minLevel,
    pretty: config.pretty,
    redact: true,
    silent: config.console === false
  });
  isInitialized = true;
}

/**
 * Stable service names for browser logging.
 *
 * @example
 * ```ts
 * import { LOG_SERVICES } from "@tsu-stack/logger/client";
 *
 * initLog({ service: LOG_SERVICES.WEB_CLIENT });
 * ```
 */
export { LOG_SERVICES };

/**
 * Records browser diagnostics from event handlers or effects. Use a stable event
 * name with an optional HTTP status or error name. The current opaque user ID is
 * attached when available. Keep raw error messages, stacks, and user data out of payloads.
 *
 * @example
 * ```ts
 * import { log } from "@tsu-stack/logger/client";
 *
 * log.error({ event: "ui.error.caught", error: { name: error.name } });
 * ```
 */
export const log = {
  debug: browserLog("debug"),
  error: browserLog("error"),
  fatal: browserLog("fatal"),
  info: browserLog("info"),
  trace: browserLog("trace"),
  warn: browserLog("warn")
};

/**
 * Attaches an opaque user ID to future browser log events.
 * Use when the current session resolves in a client provider. The ID is telemetry context.
 *
 * @example
 * ```ts
 * import { setIdentity } from "@tsu-stack/logger/client";
 *
 * setIdentity(user.id);
 * ```
 */
export function setIdentity(id: string) {
  if (!isBrowserRuntime()) {
    return;
  }

  userId = BrowserLogFieldsSchema.shape.user.unwrap().shape.id.safeParse(id).data;
}

/**
 * Clears the user ID attached to future browser events.
 * Use after sign-out, session expiry, or identity provider cleanup.
 *
 * @example
 * ```ts
 * import { clearIdentity } from "@tsu-stack/logger/client";
 *
 * clearIdentity();
 * ```
 */
export function clearIdentity() {
  if (!isBrowserRuntime()) {
    return;
  }

  userId = undefined;
}

function browserLog(level: LogLevel) {
  return (input: BrowserLogInput) => {
    if (!isBrowserRuntime()) return;
    const result = BrowserLogFieldsSchema.safeParse({ ...input, user: userId ? { id: userId } : undefined });
    if (result.success) evlogLog[level](result.data);
  };
}
