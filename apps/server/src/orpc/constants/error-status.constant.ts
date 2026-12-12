import { COMMON_ERROR_STATUSES } from "@orpc/server";

export const ERROR_STATUSES: Record<string, number> = { ...COMMON_ERROR_STATUSES, SERVICE_UNAVAILABLE: 503 };
