import { z } from "zod";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import { TRACE_ID_PATTERN } from "#@/shared/lib/request-context.lib";

const ERROR_MESSAGE_LIMIT = 160;
const ERROR_STACK_LIMIT = 1536;
const COMPONENT_STACK_LIMIT = 768;

const ErrorCodeSchema = z.union([
  z.enum(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "ENOENT", "EACCES", "EPIPE"]),
  z
    .string()
    .max(64)
    .regex(/^[A-Z][A-Z0-9]{1,19}(?:_[A-Z][A-Z0-9]{0,19}){1,5}$/)
]);

const ErrorDiagnosticSchema = z.object({
  name: z.enum([
    "Error",
    "TypeError",
    "RangeError",
    "ReferenceError",
    "SyntaxError",
    "AggregateError",
    "AbortError",
    "DOMException",
    "EvalError",
    "URIError",
    "ORPCError",
    "EvlogError",
    "HTTPException"
  ]),
  code: ErrorCodeSchema,
  message: z.string().max(ERROR_MESSAGE_LIMIT),
  stack: z.string().max(ERROR_STACK_LIMIT).optional()
});

type ErrorDiagnostic = z.output<typeof ErrorDiagnosticSchema>;

export const BROWSER_MAX_BATCH_SIZE = 15;
export const BROWSER_MAX_EVENT_BYTES = 4096;

export const LogNameSchema = z
  .string()
  .max(96)
  .regex(/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/);
const RouteTemplateSchema = z
  .string()
  .max(120)
  .regex(/^\/[\w./$\-{}:*+]*$/);

export const BrowserLogFieldsSchema = z.object({
  event: LogNameSchema,
  route: RouteTemplateSchema.optional(),
  status: z.number().int().min(100).max(599).optional(),
  traceId: z.string().regex(TRACE_ID_PATTERN).optional(),
  requestId: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[\w-=]+$/)
    .optional()
});

const BrowserMechanismSchema = z.enum([
  "react-boundary",
  "router-boundary",
  "event-handler",
  "window-error",
  "unhandled-rejection",
  "rpc"
]);

export const BrowserDiagnosticFieldsSchema = BrowserLogFieldsSchema.extend({
  mechanism: BrowserMechanismSchema,
  error: ErrorDiagnosticSchema,
  componentStack: z.string().max(COMPONENT_STACK_LIMIT).optional()
});

const BrowserEventSchema = z
  .object({
    ...BrowserLogFieldsSchema.shape,
    environment: z
      .string()
      .min(1)
      .max(32)
      .regex(/^[\w.-]+$/),
    service: z.literal(LOG_SERVICES.WEB_CLIENT),
    level: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]),
    timestamp: z.iso.datetime().max(40),
    version: z
      .string()
      .regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i)
      .optional()
      .catch(undefined),
    mechanism: BrowserMechanismSchema.optional(),
    error: ErrorDiagnosticSchema.optional(),
    componentStack: z.string().max(COMPONENT_STACK_LIMIT).optional()
  })
  .refine((event) => (!event.error ? !event.mechanism && !event.componentStack : !!event.mechanism), {
    message: "Invalid browser error diagnostics",
    path: ["error"]
  });

export const BrowserLogPayloadSchema = z.object({ event: BrowserEventSchema }).transform(({ event }) => {
  const { error, mechanism, componentStack, ...fields } = event;
  if (!error || !mechanism) return { event: fields };
  const sanitizedComponentStack = sanitizeStack(componentStack, { component: true });
  return {
    event: {
      ...fields,
      mechanism,
      ...(sanitizedComponentStack && { componentStack: sanitizedComponentStack }),
      error: sanitizeError(error)
    }
  };
});

export type LogName = `${string}.${string}`;
export type BrowserLogInput = Omit<z.input<typeof BrowserLogFieldsSchema>, "event"> & { event: LogName };
export type BrowserErrorInput = BrowserLogInput &
  Pick<z.input<typeof BrowserDiagnosticFieldsSchema>, "mechanism" | "componentStack"> & { error: unknown };
export type BrowserLogPayload = z.output<typeof BrowserLogPayloadSchema>;

export const BrowserLogBatchSchema = z.array(BrowserLogPayloadSchema).max(BROWSER_MAX_BATCH_SIZE);

const FALLBACK_MESSAGE = "Unexpected exception";
const SOURCE_PATH =
  /(?:^|\/)((?:(?:apps\/(?:web|server)|packages\/[a-z][\w-]{0,29})\/src|src)\/(?:[\w.$()[\]{}-]{1,38}\/){0,10}[\w.$()[\]{}-]{1,48}\.[cm]?[jt]sx?)$/;
const BUILD_ASSET = /(?:^|\/)(assets\/[\w.-]{1,65}-[\w-]{8,24}\.m?js)$/;
const VITE_DEPENDENCY = /(?:^|\/)(node_modules\/\.vite\/deps\/[@\w.-]{1,100}\.m?js)$/;
const SERVER_CHUNK = /(?:^|\/)(\.output\/(?:server\/)?(?:_ssr\/|chunks\/)?[\w.-]{1,100}\.m?js)$/;
const NAMED_STACK_FRAME = /^[\w.$<>* ]*@/;
const COMPONENT_FRAME = /^(?:at|in) ([A-Z][A-Za-z0-9]{1,39})(?= \(|$)/;
const SAFE_PROPERTIES = new Set(["length", "map", "filter", "reduce", "forEach", "id", "name", "status", "data"]);
const SAFE_MESSAGES = new Set([
  "Unexpected exception",
  "A non-Error value was thrown",
  "Failed to fetch",
  "Load failed",
  "NetworkError when attempting to fetch resource.",
  "Maximum call stack size exceeded",
  "Invalid array length",
  "Invalid time value",
  "Assignment to constant variable.",
  "Unexpected end of JSON input"
]);

function safeMessage(value: unknown, name: ErrorDiagnostic["name"]) {
  if (typeof value !== "string" || value.length > ERROR_MESSAGE_LIMIT) return FALLBACK_MESSAGE;
  if (SAFE_MESSAGES.has(value)) return value;
  if (name === "TypeError") {
    const access =
      /^Cannot (read|set) properties of (undefined|null)(?: \((?:reading|setting) '([\w$]{1,16})'\))?$/.exec(value);
    if (access) {
      const [, action, receiver, property] = access;
      const accessType = action === "read" ? "reading" : "setting";
      return property && SAFE_PROPERTIES.has(property)
        ? "Cannot " + action + " properties of " + receiver + " (" + accessType + " '" + property + "')"
        : "Cannot " + action + " properties of " + receiver;
    }
    if (value === "Value is not a function" || /^[\w.$[\]]{1,64} is not a function$/.test(value)) {
      return "Value is not a function";
    }
  }
  if (
    name === "ReferenceError" &&
    (value === "Identifier is not defined" || /^[\w$]{1,64} is not defined$/.test(value))
  ) {
    return "Identifier is not defined";
  }
  return FALLBACK_MESSAGE;
}

function frameLocation(raw: string, browserOrigin?: string) {
  if (
    !/^(?:(?:at|in)\s+|[a-z]+:\/\/|[a-z]:[\\/]|\/|(?:assets|src|apps|packages|node_modules|\.output)\/)/i.test(raw) &&
    !NAMED_STACK_FRAME.test(raw)
  ) {
    return;
  }
  let frame = raw.replace(/^(?:at|in)\s+(?:async\s+)?/, "");
  const paren = frame.lastIndexOf(" (");
  if (paren >= 0 && frame.endsWith(")")) frame = frame.slice(paren + 2, -1).replace(/^at\s+/, "");
  else frame = frame.replace(NAMED_STACK_FRAME, "");

  const location = /^(.*):(\d{1,8}):(\d{1,8})$/.exec(frame);
  if (!location) return;
  const [, address = "", line, column] = location;
  let path: string;
  try {
    path = decodeURI(address.split(/[?#]/, 1)[0] ?? "").replaceAll("\\", "/");
  } catch {
    return;
  }
  if (/(?:^|\/)\.{1,2}(?:\/|$)/.test(path)) return;

  const asset = BUILD_ASSET.exec(path)?.[1];
  if (
    /^https?:\/\//i.test(address) &&
    !/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(address) &&
    !(browserOrigin && address.startsWith(browserOrigin + "/"))
  ) {
    return asset && asset + ":" + line + ":" + column;
  }
  if (/(?:^|\/)node_modules\//.test(path)) {
    const dependency = VITE_DEPENDENCY.exec(path)?.[1];
    return dependency && dependency + ":" + line + ":" + column;
  }

  const source = SOURCE_PATH.exec(path)?.[1];
  const chunk = SERVER_CHUNK.exec(path)?.[1];
  const file = asset ?? source ?? chunk;
  return file && file + ":" + line + ":" + column;
}

export function sanitizeStack(
  value: unknown,
  { component = false, browserOrigin }: { component?: boolean; browserOrigin?: string } = {}
) {
  if (typeof value !== "string") return;
  const frames: string[] = [];
  const budget = component ? COMPONENT_STACK_LIMIT : ERROR_STACK_LIMIT;
  let length = 0;
  for (const raw of value.slice(0, 16_384).split("\n", 48)) {
    if (raw.length > 1024) continue;
    const text = raw.trim();
    const location = frameLocation(text, browserOrigin);
    const name = component ? COMPONENT_FRAME.exec(text)?.[1] : undefined;
    const frame = name ? (location ? "at " + name + " (" + location + ")" : "at " + name) : location;
    if (!frame) continue;
    length += frame.length + 1;
    if (length > budget || frames.length >= 12) break;
    frames.push(frame);
  }
  return frames.length > 0 ? frames.join("\n") : undefined;
}

export function sanitizeError(error: unknown, browserOrigin?: string): ErrorDiagnostic {
  if (!error || typeof error !== "object") {
    return { name: "Error", code: "NON_ERROR_THROWN", message: "A non-Error value was thrown" };
  }
  try {
    const name = ErrorDiagnosticSchema.shape.name.safeParse("name" in error ? error.name : undefined).data ?? "Error";
    const code = ErrorCodeSchema.safeParse("code" in error ? error.code : undefined).data ?? "UNEXPECTED_ERROR";
    const stack = sanitizeStack("stack" in error ? error.stack : undefined, { browserOrigin });
    return {
      name,
      code,
      message: safeMessage("message" in error ? error.message : undefined, name),
      ...(stack && { stack })
    };
  } catch {
    return { name: "Error", code: "UNEXPECTED_ERROR", message: FALLBACK_MESSAGE };
  }
}
