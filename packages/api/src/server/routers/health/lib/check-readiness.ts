import { type HealthCheckResult, type HealthChecks } from "@tsu-stack/core/health";
import { checkIsDbReady } from "@tsu-stack/db";

import { HEALTHCHECK_TIMEOUT_MS } from "#@/server/routers/health/constants/readiness.constant";
import { type ServiceCheckResult } from "#@/server/routers/health/types/service-check.type";

export async function checkReadiness(): Promise<HealthChecks> {
  return { database: await runCheck(checkDatabase) };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Unknown error";
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms`)), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function runCheck(check: () => Promise<ServiceCheckResult>): Promise<HealthCheckResult> {
  const startedAt = performance.now();
  try {
    const data = await withTimeout(check(), HEALTHCHECK_TIMEOUT_MS);
    const latencyMs = Math.round(performance.now() - startedAt);
    if (data.status === "unhealthy") return { ...data, latencyMs, status: "unhealthy" };
    return { ...data, latencyMs, status: "healthy" };
  } catch (error) {
    return {
      error: getErrorMessage(error),
      latencyMs: Math.round(performance.now() - startedAt),
      status: "unhealthy"
    };
  }
}

async function checkDatabase(): Promise<ServiceCheckResult> {
  const isReady = await checkIsDbReady();
  return { status: isReady ? "healthy" : "unhealthy" };
}
