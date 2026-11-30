# API fetching

Use TanStack Query for remote data. Keep one operation per module when practical, with hook names such as `useGetProfileQuery` and `useUpdateProfileMutation`.

- A query module normally exposes key helpers, an options factory, and a hook. Use the typed oRPC client’s `.key({ input })` and `.queryOptions({ input })`. Infer results from the producer when an explicit result type helps.
- A mutation module owns the options, hook, and any cache updates or invalidation. Use `.mutationOptions()` for oRPC and the existing provider client for provider-owned operations. Update only affected caches using shared key helpers. Keep raw provider and query wiring out of components.
- For a browser-side protected read, follow the [dashboard query](../apps/web/src/pages/dashboard/api/get-private-data.query.ts) and [its UI](../apps/web/src/pages/dashboard/ui/private-data-card.tsx). The query uses the typed client and scopes cached results by the signed-in user. The [server procedure](../packages/api/src/server/routers/private/index.ts) derives the user from the session.
- For route warming, freshness, cancellation, and mutation reconciliation, follow [Web routes and data flow](data-flow.md). Import shared domain inputs and defaults from [Core](core.md).
- For oRPC mutation errors and wrapper coverage, follow [oRPC](orpc.md#errors-and-outcomes) and its [testing guidance](orpc.md#testing).
