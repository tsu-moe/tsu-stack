import { z } from "zod";

import { LOG_SERVICES } from "#@/shared/constants/log-services.constant";
import { TRACE_ID_PATTERN } from "#@/shared/lib/request-context.lib";

export const BROWSER_MAX_BATCH_SIZE = 15;
const BROWSER_MAX_EVENT_BYTES = 4096;
const encoder = new TextEncoder();

const ErrorDiagnosticSchema = z.object({
  name: z.string(),
  code: z.union([z.string(), z.number()]).optional(),
  message: z.string(),
  stack: z.string().optional()
});

export function readErrorDiagnostic(error: unknown): z.output<typeof ErrorDiagnosticSchema> {
  if (typeof error === "string") return { name: "Error", message: error };
  if (error && typeof error === "object") {
    try {
      const candidate = error as Partial<Record<keyof z.input<typeof ErrorDiagnosticSchema>, unknown>>;
      const { name, message, stack, code } = candidate;
      if (typeof message === "string") {
        return {
          name: typeof name === "string" ? name : "Error",
          message,
          ...(typeof stack === "string" && { stack }),
          ...((typeof code === "string" || (typeof code === "number" && Number.isFinite(code))) && { code })
        };
      }
    } catch {
      // An arbitrary thrown object can expose throwing getters.
    }
  }
  return { name: "Error", message: "A non-Error value was thrown" };
}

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

  componentStack: z.string().optional()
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
    componentStack: z.string().optional()
  })
  .refine((event) => (!event.error ? !event.mechanism && !event.componentStack : !!event.mechanism), {
    message: "Invalid browser error diagnostics",
    path: ["error"]
  });

export const BrowserLogPayloadSchema = z
  .object({ event: BrowserEventSchema })
  .refine((payload) => encoder.encode(JSON.stringify(payload)).byteLength <= BROWSER_MAX_EVENT_BYTES, {
    message: "Browser log event is too large"
  });

export type LogName = `${string}.${string}`;
export type BrowserLogInput = Omit<z.input<typeof BrowserLogFieldsSchema>, "event"> & { event: LogName };
export type BrowserErrorInput = BrowserLogInput &
  Pick<z.input<typeof BrowserDiagnosticFieldsSchema>, "mechanism" | "componentStack"> & { error: unknown };
export type BrowserLogPayload = z.output<typeof BrowserLogPayloadSchema>;

export const BrowserLogBatchSchema = z.array(BrowserLogPayloadSchema).max(BROWSER_MAX_BATCH_SIZE);
