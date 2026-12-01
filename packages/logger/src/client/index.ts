import { initLogger as initEvlogLogger, isLevelEnabled, log as evlogLog, type LogLevel } from "evlog";
import { createHttpLogDrain, type HttpLogDrainOptions } from "evlog/http";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import { DIAGNOSTIC_REDACTION } from "#@/shared/lib/diagnostic-redaction.lib";
import {
  BROWSER_MAX_BATCH_SIZE,
  BrowserDiagnosticFieldsSchema,
  BrowserLogFieldsSchema,
  BrowserLogPayloadSchema,
  readErrorDiagnostic,
  type BrowserErrorInput,
  type BrowserLogInput
} from "#@/shared/lib/diagnostics.lib";

type ClientLoggerConfig = {
  batchedTransport?: HttpLogDrainOptions;
  console?: boolean;
  enabled?: boolean;
  environment?: string;
  minLevel?: NonNullable<Parameters<typeof initEvlogLogger>[0]>["minLevel"];
  pretty?: boolean;
  getRoute?: () => string | undefined;
  version?: string;
};

let isInitialized = false;
let getRoute: ClientLoggerConfig["getRoute"];
const encoder = new TextEncoder();

function boundText(value: unknown, bytes: number) {
  if (typeof value !== "string") return value;
  const fits = (text: string) => encoder.encode(JSON.stringify(text)).byteLength <= bytes;
  if (value.length <= bytes && fits(value)) return value;

  let prefix = "";
  let remaining = bytes - 5; // JSON quotes and the UTF-8 ellipsis.
  for (const character of value) {
    remaining -= encoder.encode(JSON.stringify(character)).byteLength - 2;
    if (remaining < 0) break;
    prefix += character;
  }
  return prefix + "…";
}

function isBrowserRuntime() {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

export function initLog(config: ClientLoggerConfig) {
  if (!isBrowserRuntime() || isInitialized) return;

  const transport = config.batchedTransport;
  const batch = transport?.pipeline?.batch;
  const queue = transport
    ? createHttpLogDrain({
        ...transport,
        drain: { ...transport.drain, credentials: "omit", useBeacon: false },
        pipeline: {
          ...transport.pipeline,
          batch: {
            intervalMs: batch?.intervalMs ?? 2000,
            size: Math.max(1, Math.min(batch?.size ?? BROWSER_MAX_BATCH_SIZE, BROWSER_MAX_BATCH_SIZE))
          }
        }
      })
    : undefined;
  initEvlogLogger({
    drain:
      queue &&
      (({ event }) => {
        if (!isLevelEnabled(event.level, "warn")) return;
        const { componentStack } = event;
        const error = event.error == null ? undefined : readErrorDiagnostic(event.error);
        const parsed = BrowserLogPayloadSchema.safeParse({
          event: {
            ...event,
            componentStack: boundText(componentStack, 700),
            error: error && {
              name: boundText(error.name, 96),
              code: boundText(error.code, 96),
              message: boundText(error.message, 640),
              stack: boundText(error.stack, 1600)
            }
          }
        });
        if (parsed.success) queue(parsed.data);
      }),
    enabled: config.enabled,
    env: { environment: config.environment, version: config.version, service: LOG_SERVICES.WEB_CLIENT },
    minLevel: config.minLevel ?? "warn",
    pretty: config.pretty ?? (config.environment === "production" ? false : undefined),
    redact: DIAGNOSTIC_REDACTION,
    silent: config.console === false
  });
  getRoute = config.getRoute;
  isInitialized = true;
  window.addEventListener("error", ({ error }) => {
    if (error != null) log.error({ error, event: "ui.unhandled.exception", mechanism: "window-error" });
  });
  window.addEventListener("unhandledrejection", ({ reason }) => {
    log.error({ error: reason, event: "ui.unhandled.rejection", mechanism: "unhandled-rejection" });
  });
}

export const log = {
  debug: browserLog("debug"),
  error: (input: BrowserLogInput | BrowserErrorInput) => browserFailure("error", input),
  fatal: (input: BrowserLogInput | BrowserErrorInput) => browserFailure("fatal", input),
  info: browserLog("info"),
  trace: browserLog("trace"),
  warn: browserLog("warn")
};

function browserLog(level: LogLevel) {
  return (input: BrowserLogInput) => {
    if (!isInitialized) return;
    const result = BrowserLogFieldsSchema.safeParse(input);
    if (result.success) evlogLog[level](result.data);
  };
}

function browserFailure(level: "error" | "fatal", input: BrowserLogInput | BrowserErrorInput) {
  if (!isInitialized) return;
  if (!("error" in input)) {
    browserLog(level)(input);
    return;
  }
  // The core evlog serializer can compact browser stacks in a runtime without process.
  const error = readErrorDiagnostic(input.error);
  if (error.name === "AbortError") return;
  const result = BrowserDiagnosticFieldsSchema.safeParse({
    ...input,
    route: input.route ?? getRoute?.()
  });
  if (!result.success) return;
  evlogLog[level]({ ...result.data, error });
}
