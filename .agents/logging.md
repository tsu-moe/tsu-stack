# Logging

## Required for every application

- Import `@tsu-stack/logger/client` in the browser and `@tsu-stack/logger/server` on the server. Use framework adapters under `/server/hono` and `/server/tanstack-start`. The package root provides request ID utilities.
- Let the adapter emit one structured event per request. Use `logger.set(fields)` to add an operation such as `order.fulfill`, a matched route template, and relevant opaque IDs or safe state. Use lowercase dot-separated names and hyphens within segments.
- Report unexpected errors once at the boundary that owns the failure. Preserve bounded, sanitized diagnostic messages and useful stack frames. Include stable error codes when available. Use safe messages and structured context when exception text may contain private data.
- Use ERROR for unexpected failures, WARN for actionable degradation, INFO for meaningful outcomes, and DEBUG for investigation. Use `logger.outcome(event, fields)` for terminal results that must survive sampling.
- Retain unexpected request failures, slow requests, named outcomes, and audits. Retain actionable 4xx responses as appropriate. Sample routine requests and expected business rejections.
- Validate inbound `X-Request-Id`, generate one when missing or invalid, echo the effective ID, and propagate it across related calls. Attach a request ID to browser telemetry when you know which request caused the failure.
- Log small, allowlisted fields. Exclude credentials, tokens, cookies, bodies, raw request paths and queries, and user or session objects. Keep production logs restricted to authorized operators.

## Required when applicable

- For browser error boundaries and caught action failures, use the existing error logging API with event, mechanism, original error, and matched route when available. Capture unhandled errors and rejections at browser startup. Exclude cancellations, validation failures, and expected business rejections. Validate and sanitize browser reports at ingestion. Treat browser telemetry as untrusted input, never as authoritative audit or security evidence. Use `client.level` and `client.version` for browser investigations.
- For background jobs and work outside a request, create a standalone logger and emit one event when the operation ends. Include a job ID or originating request ID when relevant.
- For accountable actions, use `logger.audit(...)` or standalone `audit(...)` with a verified actor, action, target, and outcome. Record success after commit. Keep audit records separate from ordinary incident context. Browser events cannot produce audit records.
- For critical business outcomes and external service failures, attach the operation, safe reason or error code, and relevant record ID or retry attempt. Record important terminal results with `outcome()`.
- When requests cross service boundaries or an upstream trace exists, preserve and propagate W3C Trace Context (`traceparent`). A tracing backend is not required.
- For bundled production frontends, retain the map archive from the deployed build in restricted storage. Match the frontend Git SHA and the logged hashed asset name, then resolve the line and column. See [Browser source maps](../.github/README.md#browser-source-maps).

## Optional advanced capabilities

Introduce distributed tracing infrastructure, error fingerprinting and aggregation, custom sampling, telemetry pipelines, metrics, observability integrations, or shared error catalogs only when an application has a demonstrated need.
