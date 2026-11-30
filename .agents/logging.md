# Logging

Use evlog through `@tsu-stack/logger`. Let the framework adapter emit one wide event per request. Add context as facts become available. Use a standalone wide event for a job or independent action. Use simple logs for process diagnostics outside those boundaries.

Use the package root for request IDs, `/client` for browser logging, and `/server` for server logging and audit. Import Hono and TanStack Start middleware from `/server/hono` and `/server/tanstack-start` respectively. See [Workspace packages](organization.md#organize-workspace-packages) for the layout and public API convention.

## Business-critical features

Instrument critical workflows in the same change. Choose a stable operation, attach an opaque business record ID, and carry the request or workflow correlation ID across jobs and callbacks. Record a retained terminal outcome after the result is known. Include safe state, attempt, or reason fields. Verify a representative success and actionable failure or denial. See [Testing](testing.md) for focused boundary coverage.

## Wide events

- Use `logger.set(fields)` for sampled context, `logger.outcome(event, fields)` for results that should survive request sampling, and `logger.error(error)` at the boundary that owns the failure. Routine reads and retry steps use existing telemetry.
- Name an operation `noun.verb` such as `order.fulfill`, and an event for the outcome such as `order.fulfilled` or `order.fulfillment.failed`. Use lowercase dot-separated names and hyphens within multiword segments. Put changing IDs, labels, and reasons in fields.
- Use INFO for completed outcomes, WARN for actionable degradation, ERROR for failures, and DEBUG for investigation. Put only small plain structured fields on the event.
- Hono uses `c.get("log")`; Start and oRPC pass a request logger. Middleware owns the single emit and HTTP fields. Complete enrichment before returning the response. Standalone jobs, independent actions, and work after response or during streaming use their own logger with correlation. `error()` does not emit. Treat emitted instances as sealed.
- Let the observing boundary record an unexpected failure once. Pass the original `Error` to `logger.error(error)` when you own that boundary. evlog captures the stack. Shared redaction removes exception text from the stack header and redacts the raw message, cause, and data fields.
- For an expected failure, record a stable error code and safe operation context. Use `createError` for deliberate errors that need a public message, reason, or recovery action. Add a typed [evlog error catalog](https://www.evlog.dev/learn/catalogs) when several callers share the same errors. Keep public recovery text safe for the person receiving it.

## Audit records

Use the reserved `audit` envelope for provisioning, access changes, credential revocation, exports, deletion, and other accountable actions. A request logger holds one audit record. Use its `logger.audit(...)` for a single action and standalone `audit(...)` from `@tsu-stack/logger/server` for hooks, background work, or each independent batch action.

- Use a stable `audit.action` in `noun.verb` form and `audit.outcome` of `success`, `failure`, or `denied`. Record success after commit and record authorization denials. Build the actor from verified server identity and use a stable actor type and ID. Include known safe target type/ID, verified tenant ID where applicable, stable reason, and allowlisted changes.
- Correlate request records with `requestId` and standalone/batch records with `audit.correlationId`. Use `audit.causationId` for a direct causal link. evlog adds version and retry dedupe fields and retains audits past sampling. Check the installed evlog version’s dedupe semantics before using the generated key as a store uniqueness constraint.
- Keep credentials, email, raw errors, personal prose, and session data out of audits. Add IP or user agent only when a deployment documents the need and verifies the source. The starter emits `user.create` for persisted account provisioning, including the provisioning service as actor, without recording synthetic duplicates.
- Expose allowed fields through an authorized, scope-filtered, paginated server projection with an opaque row ID, timestamp, version, action, and outcome. Share action constants when producers and consumers need them. Use the full action for localized UI lookup, with a generic fallback for unknown actions or versions.
- Console output is the default. Deployments needing searchable history configure a drain on each emitter, authorized access, retention, and verified flush/retry behavior. Use an append-only or scoped dataset, and consider evlog’s `auditOnly` and `signed` wrappers for integrity. Use a transaction or outbox when the audit must commit atomically with the change. See the [evlog audit schema](https://www.evlog.dev/use-cases/audit/schema) and [pipeline](https://www.evlog.dev/use-cases/audit/pipeline).

## Request and browser telemetry

- Retain errors, slow requests, and deliberate outcomes via shared `REQUEST_LOG_SAMPLING`. Include correlation, method, status, and duration. Use a route template or stable operation in place of the raw request path. Keep only the request ID header in Hono drain metadata. Validate inbound request IDs and echo the effective `X-Request-Id`. IDs correlate events. Authorization comes from verified identity. Avoid speculative session lookups for log enrichment.
- Never log credentials, tokens, cookies, auth headers, bodies, raw URLs or query strings with sensitive data, or whole user/session objects. Allowlist minimal fields and opaque IDs. Extend the shared redaction config for new sensitive field families. Log client IP only when necessary and resolved through the trusted proxy boundary.
- Use the router error boundary to report unexpected browser render errors. Include a stable event, error type, matched route template, and browser build version. Keep raw browser messages and stacks local. Clear the minimum client identity on logout, expiry, no-user result, and provider cleanup. Browser ingestion strips audit data and uses `source: "client"` with nested client severity. Page on trusted server provenance.
- Keep liveness cheap and outside readiness limits. Exclude health probes and log ingestion from request logging to avoid probe noise and recursion. Keep the [request pipeline](../apps/server/src/http/app.ts) and [operational limits](../apps/server/src/http/operations/index.ts) aligned with the test cases and deployment probe cadence. In-memory limits are per process or isolate. Global protection needs a shared or edge limit. Fix address resolution when requests collapse into the `unknown` bucket.
- Bootstrap modules may use small `console.debug` diagnostics before the logger is initialized.

## Investigate a production failure

1. Find the wide event by time range and service. Filter server failures by HTTP status or severity. Filter browser failures by `source: "client"` and `client.level`. The outer severity and version describe server ingestion.
2. Read the request ID, operation, route, and error code. Use the same request ID to find related records. For a browser render failure without a request ID, use the browser route and `client.version`. A render failure can occur after a successful HTTP response.
3. Check out the recorded build commit. Read the captured server stack or follow the error code to its definition. For minified browser stacks, use your error monitor's release-matched source maps when configured.
4. Give the investigating agent a scoped view of the relevant logs and repository. Include the time window, build SHA, route or operation, representative error, and related request IDs. Keep credentials and audit records outside incident context.

Use the existing deployment's telemetry store. Use [evlog's native drains](https://www.evlog.dev/integrate/adapters/overview) when the deployment needs a persisted destination. Keep production stacks in a restricted dataset. Set `SOURCE_COMMIT` at build and deploy so an agent can match a report to source.

Use `evlog map --no-write` from an app directory as a discovery aid. Read the middleware and handler before acting on a finding. The score reflects static patterns and can include tests or miss shared wrappers.
