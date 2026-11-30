import { type AuditInput as EvlogAuditInput } from "evlog";

import { type requestLogger } from "#@/server/libs/evlog-request.lib";
import { type LogName } from "#@/shared/types/browser-log.type";

type LogValue = string | number | bigint | boolean | null | undefined | LogObject | readonly LogValue[];
type LogObject = { [key: string]: LogValue };
export type LogFields = LogObject & { operation?: LogName };

export type AuditInput = EvlogAuditInput & { action: LogName; outcome: NonNullable<EvlogAuditInput["outcome"]> };
export type AuditSubject = Omit<AuditInput, "outcome" | "reason">;

export type JsonValue = string | number | boolean | null | JsonFields | JsonValue[];
export type JsonFields = { [key: string]: JsonValue | undefined };

/**
 * Request-scoped logger supplied by Hono and TanStack Start middleware.
 * Use `set` for context, `outcome` for a completed result, `error` for a
 * failure owned by this boundary, and `audit` for a single audit record.
 * Finish enrichment before the request returns.
 *
 * @example
 * ```ts
 * function recordOrderFulfilled(logger: RequestLogger, orderId: string) {
 *   logger.set({ operation: "order.fulfill" });
 *   logger.outcome("order.fulfilled", { order: { id: orderId } });
 * }
 * ```
 */
export type RequestLogger = ReturnType<typeof requestLogger>;
