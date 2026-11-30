export const RESERVED_LOG_FIELDS = new Set([
  "audit",
  "event",
  "source",
  "service",
  "environment",
  "version",
  "commitHash",
  "region",
  "requestId",
  "hostname",
  "path",
  "method",
  "status",
  "timestamp",
  "level",
  "duration",
  "durationMs",
  "_forceKeep",
  "_durationMs",
  "_auditForceKeep"
]);
export const UNSAFE_LOG_KEYS = new Set(["__proto__", "constructor", "prototype"]);
