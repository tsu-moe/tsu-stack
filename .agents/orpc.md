# oRPC procedures and errors

Use the shared procedure factories. Choose `publicProcedure` for public reads, `protectedProcedure` for normal authenticated work, and [fresh protection](auth.md#sessions-and-guards) when revocation must take effect immediately.

- Add OpenAPI metadata with `.meta(openapi({ method, description }))` using `openapi` from `@orpc/openapi`. Declare the Zod input when the operation accepts input, plus an explicit output schema. See the [health router](../packages/api/src/routers/health/index.ts).
- Group server procedures by domain under `routers/<domain>/index.ts`, using names such as `byId`, `search`, `edit`, and `remove`. Keep DB access nearby and reserve API `lib/` for cross-router infrastructure.
- Source shared schemas from [Core](core.md). Keep transport-only shapes with the router. Return repo-native fields where possible and convert server-only values at the edge.

## Errors and outcomes

Define expected errors with `.errors({ ... })` and throw `errors.MY_ERROR()`. Use a typed `data` schema for safe fields the client needs. Use raw `ORPCError` for framework glue or interoperability. Let the shared boundary handle unexpected exceptions.

At the client, narrow with `isDefinedError` from `@orpc/client`, switch on `error.code`, and read `error.data` only where defined. Map errors to safe user-facing copy and use a generic fallback for unexpected failures. See [API fetching](api-fetching-patterns.md) for wrappers.

Use `context.logger` and let middleware emit. Attach useful outcome context with the [logging conventions](logging.md), including audit records for accountability-relevant actions.

## Testing

Use `call(procedure, input, { context })` from `@orpc/server` to test validation, middleware, auth, handler results, and typed errors. Import the smallest procedure or router that owns the behavior. Build a typed `OrpcContext` with a real `createRequestLogger` and test-local session fixtures. Keep procedures and middleware real and stub only I/O or nondeterminism at their boundaries.

- Pair anonymous `UNAUTHORIZED` with a valid session reaching the handler. Cover role, ownership, or expiry when the procedure owns that behavior.
- Assert public error codes and defined data in direct calls. Use transport tests for HTTP status, headers, cookies, serialization, CORS, and mounting.
- Test client wrappers when they own key construction, cache updates, or error mapping. Use browser coverage for user workflows. See [Testing](testing.md) for isolation and test placement.
