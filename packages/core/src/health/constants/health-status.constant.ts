export const HEALTH_STATUSES = ["healthy", "unhealthy"] as const;

export const HEALTH_STATUS_LABELS = {
  healthy: "Healthy",
  unhealthy: "Unhealthy"
} as const satisfies Record<(typeof HEALTH_STATUSES)[number], string>;
