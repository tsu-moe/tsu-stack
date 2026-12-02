# API fetching

Use TanStack Query for remote data. Keep one operation per module when practical, with hook names such as `useGetProfileQuery` and `useUpdateProfileMutation`.

- A query module owns its hook and exposes key helpers or an options factory when other callers need them. Use the typed oRPC client’s `.key({ input })` and `.queryOptions({ input })`. Infer results from the producer when an explicit result type helps.
- A mutation module owns the options, hook, and any cache updates or invalidation. Use `.mutationOptions()` for oRPC and the existing provider client for provider-owned operations. Update only affected caches using shared key helpers. Keep raw provider and query wiring out of components.
- Scope cached results for protected reads by the signed-in user. Use the typed client in the query module and derive the caller's identity from the server session.
- For route warming, freshness, cancellation, and mutation reconciliation, follow [Web routes and data flow](data-flow.md). Import shared domain inputs and defaults from [Core](core.md).
- For oRPC mutation errors and wrapper coverage, follow [oRPC](orpc.md#errors-and-outcomes) and its [testing guidance](orpc.md#testing).
