# Auth

Better Auth owns `/auth/*` in Hono. In either Node.js variant, import `auth` from the auth package. In a Worker, call `createAuth()` from the same package within the request. Use its `/react` export for the browser client and `/tanstack-start` for session queries, hooks, and middleware. Reuse account operations such as `updateUser({ name })` when they fit. Keep identity server-owned and use the shared auth Query cache for UI consistency.

Keep each auth form, validation schema, and mutation with the page that owns it. Share panel and field rendering, form actions, and sign-out through the auth feature where multiple consumers need them.

## Sessions and guards

- The Start [`$getUser` server function](../packages/auth/src/tanstack-start/functions/user.ts) calls `getUser` to read request headers and forward refresh cookies. Reuse `getAuthUserQueryOptions()` in loaders and React. It is fresh for five minutes, uses ten-minute GC in browsers and infinite GC on the server, and refetches on focus.
- Keep a public session query with the widget that displays optional signed-in state. On mount, it reuses fresh cached results and fetches when the result is missing or stale. It revalidates on focus or reconnect. Router dehydration omits anonymous session results so prerendered pages look up the browser session after hydration.
- Protected and guest layouts use the auth feature’s navigation query to read the static cache and start normal revalidation. Protected routes redirect to sign-in with a validated return URL and recheck on session expiry. Skip the expiry redirect if navigation has already reached a guest route so the original return URL is preserved. Guest routes validate the redirect against the route tree.
- Use `authMiddleware` or `protectedProcedure` for normal protected work that tolerates the five-minute cookie cache. Use `freshAuthMiddleware` or `freshProtectedProcedure` for custom sensitive or destructive work that must observe revocation immediately, such as credentials, billing, roles, or account deletion. Fresh lookups bypass the cookie cache. Keep resource authorization, CSRF protection, and recent-auth requirements at the server boundary.
- Use Better Auth cookie defaults for same-site auth. Cross-domain auth needs deliberate cookie, domain, origin, and CORS settings.

## Registration and network trust

- Default auto-sign-in reveals registered emails via duplicate-signup errors. For enumeration resistance, enable email verification with a real sender and deliberate resend/sign-in behavior, or set `autoSignIn: false`. Verify uniform new/duplicate behavior and synthetic required fields where plugins need them.
- Keep `advanced.database.joins` configured for Drizzle. For custom user or session fields, update `additionalFields` and follow [schema regeneration and migration](database.md#better-auth-tables). When the client needs those fields, use `inferAdditionalFields<typeof auth>()` for Node.js or `inferAdditionalFields<ReturnType<typeof createAuth>>()` for Workers. When an existing database still has the Better Auth issuer column, follow the current dialect's migration history to remove it.

### Resolve the client IP

[Hono request middleware](../apps/server/src/http/middleware/request.ts) overwrites Better Auth's configured client IP header. Feature code uses Hono's resolved IP. In-memory limits apply per Node.js process or Worker isolate.

- For the separate Node.js API, resolve from the socket. Leave `BETTER_AUTH_TRUSTED_PROXIES` empty for direct connections. Behind proxies, trust only their exact addresses or narrow CIDRs. Resolve the forwarding chain from right to left, starting at the socket peer.
- For merged Node.js, set `BETTER_AUTH_TRUSTED_IP_HEADER` only if a trusted edge overwrites it with one validated address and requests cannot bypass that edge. Leave it unset otherwise. Invalid values and forwarding chains use the shared `unknown` bucket.
- For Workers, use `CF-Connecting-IP` from verified Cloudflare ingress. Accept one valid IPv4 or IPv6 address. Missing or invalid values use the shared `unknown` bucket. Recheck trust for other ingress and internal subrequests.

See [Web routes](data-flow.md) and [Logging](logging.md#required-when-applicable).
