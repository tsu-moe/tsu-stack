# Logging

Pass the original exception to the logger at the boundary that owns the failure. Preserve useful diagnostic messages and stack traces. Never include sensitive data in exceptions or logging context. Prefer evlog's native redaction and sampling.

- Use `@tsu-stack/logger/client` in the browser and `@tsu-stack/logger/server` on the server. Let the request adapters emit one wide event per request. Add the operation, matched route template, and relevant opaque IDs with `logger.set(fields)`. Use lowercase dot-separated operation and event names, with hyphens within segments.
- Use ERROR for unexpected failures, WARN for actionable degradation, INFO for meaningful outcomes, and DEBUG for investigation. Use `logger.outcome(event, fields)` for terminal outcomes that must survive sampling.
- Exclude credentials, personal data, bodies, raw request URLs, and session objects. Redaction is a safety net. Propagate validated request IDs and W3C Trace Context on calls across service boundaries.

## Required when applicable

- Report unexpected browser failures with the original error, mechanism, and matched route when available. Keep the React component hierarchy separate from the JavaScript stack. Exclude cancellations and expected business failures. Use `client.level` and `client.version` when investigating untrusted browser reports.
- In background jobs, emit one standalone wide event with the job ID or originating request ID when available.
- Record accountable actions with `logger.audit(...)` or `audit(...)`, using a verified actor, action, target, and outcome. Record success after commit. Browser reports cannot create audit records.

## Trace browser source maps

When you need to trace a deployed browser error, use the hidden source maps from the build that produced the deployed assets. The web build writes them to `apps/web/.cache/browser-source-maps/<git-sha>/<build-directory>/`. Keep the archive in restricted storage. If the archive is labeled `unversioned`, record the deployed build's Git SHA.

To resolve a stack frame, match the frontend release SHA and hashed JavaScript filename. Use the frame's line and column to look up the original location.

- **Coolify Compose.** If your variant ships the Coolify Compose file, the web image uses the `coolify-with-source-maps` target. Before removing the container, use `docker cp` on the deployment host to save `/usr/local/share/tsu-stack/browser-source-maps.tar.gz`.
- **Other Dockerfile deployments.** Use `coolify-with-source-maps` if your platform can select a build target and restrict image access. For the `production` target, export `/tmp/browser-source-maps.tar.gz` from the builder during the same build.
- **Workers.** Retain the archive in the build job that produces the Wrangler deployment output. Store it outside the Worker asset directory.
