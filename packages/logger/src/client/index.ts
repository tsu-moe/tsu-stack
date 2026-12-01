import { initLogger as initEvlogLogger, isLevelEnabled, log as evlogLog, type LogLevel } from "evlog";
import { createHttpLogDrain, type HttpLogDrainOptions } from "evlog/http";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import {
  BROWSER_MAX_BATCH_SIZE,
  BROWSER_MAX_EVENT_BYTES,
  BrowserDiagnosticFieldsSchema,
  BrowserLogFieldsSchema,
  BrowserLogPayloadSchema,
  sanitizeError,
  sanitizeStack,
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
const reportedErrors = new WeakSet<WeakKey>();
let getRoute: ClientLoggerConfig["getRoute"];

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
  const encoder = new TextEncoder();

  initEvlogLogger({
    drain:
      queue &&
      ((entry) => {
        if (!isLevelEnabled(entry.event.level, "warn")) return;
        const parsed = BrowserLogPayloadSchema.safeParse(entry);
        if (parsed.success && encoder.encode(JSON.stringify(parsed.data)).byteLength <= BROWSER_MAX_EVENT_BYTES) {
          queue(parsed.data);
        }
      }),
    enabled: config.enabled,
    env: { environment: config.environment, version: config.version, service: LOG_SERVICES.WEB_CLIENT },
    minLevel: config.minLevel ?? "warn",
    pretty: config.pretty,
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
  const { error } = input;
  const identity = error && typeof error === "object" ? error : undefined;
  if (identity && reportedErrors.has(identity)) return;

  const browserOrigin = window.location.origin;
  const diagnostic = sanitizeError(error, browserOrigin);
  if (diagnostic.name === "AbortError") return;
  const result = BrowserDiagnosticFieldsSchema.safeParse({
    ...input,
    route: input.route ?? getRoute?.(),
    error: diagnostic,
    componentStack: sanitizeStack(input.componentStack, { component: true, browserOrigin })
  });
  if (!result.success) return;
  if (identity) reportedErrors.add(identity);
  evlogLog[level](result.data);
}
