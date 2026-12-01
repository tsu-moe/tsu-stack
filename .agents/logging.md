# Logging

Pass the original exception to the logger at the boundary that owns the failure. Preserve useful diagnostic messages and stack traces. Never include sensitive data in exceptions or logging context. Prefer evlog's native redaction and sampling.

- Use `@tsu-stack/logger/client` in the browser and `@tsu-stack/logger/server` on the server. Let the request adapters emit one wide event per request. Add the operation, matched route template, and relevant opaque IDs with `logger.set(fields)`. Use lowercase dot-separated operation and event names, with hyphens within segments.
- Use ERROR for unexpected failures, WARN for actionable degradation, INFO for meaningful outcomes, and DEBUG for investigation. Use `logger.outcome(event, fields)` for terminal outcomes that must survive sampling.
- Exclude credentials, personal data, bodies, raw request URLs, and session objects. Redaction is a safety net. Propagate validated request IDs and W3C Trace Context on calls across service boundaries.

## Required when applicable

- Report unexpected browser failures with the original error, mechanism, and matched route when available. Keep the React component hierarchy separate from the JavaScript stack. Exclude cancellations and expected business failures. Use `client.level` and `client.version` when investigating untrusted browser reports.
- In background jobs, emit one standalone wide event with the job ID or originating request ID when available.
- Record accountable actions with `logger.audit(...)` or `audit(...)`, using a verified actor, action, target, and outcome. Record success after commit. Browser reports cannot create audit records.
- Keep deployed frontend source maps in restricted storage. Resolve frames using the frontend release SHA, hashed asset name, line, and column. See [Browser source maps](../.github/README.md#browser-source-maps).
