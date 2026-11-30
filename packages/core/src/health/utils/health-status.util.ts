import { HEALTH_STATUS_LABELS } from "#@/health/constants/health-status.constant";
import { type HealthStatus } from "#@/health/types/health.type";

export function formatHealthStatus(status: HealthStatus) {
  return HEALTH_STATUS_LABELS[status];
}
