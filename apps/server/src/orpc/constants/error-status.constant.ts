import { COMMON_ERROR_STATUS_MAP } from "@orpc/server";

export const ERROR_STATUS_MAP: Record<string, number> = { ...COMMON_ERROR_STATUS_MAP, SERVICE_UNAVAILABLE: 503 };
