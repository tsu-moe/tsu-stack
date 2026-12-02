# Environment variables

Start local development from [the env example](../packages/env/.env.example) in `packages/env/.env`. The env package validates settings with Zod and `@t3-oss/env-core`.

- Use the env package's `/server` and `/web/server` exports for `ENV_SERVER` and `ENV_WEB_SERVER`, respectively. Use `ENV_WEB_ISOMORPHIC` from its `/web` export for values shared with the browser. Expose only non-sensitive values through `VITE_`. Use `z.stringbool()` for string booleans.
- Change the owning schema, env example, and [environment docs](../.github/README.md#environment-variables) together. Keep `BETTER_AUTH_SECRET` and any PostgreSQL `DATABASE_URL` server-side.
- For Docker deployments, propagate settings through the relevant Compose services and Dockerfiles. Pass only non-sensitive values as build arguments or through Vite. Supply credentials at runtime. Use BuildKit secret mounts for build steps that need credentials. The Docker build uses the example env for validation and prerendering.
- For Worker deployments, declare required secrets in app-local Wrangler config and set credentials as Worker runtime secrets. Use Cloudflare build secrets for build steps that need credentials. For a non-secret setting used by both prerendering and the Worker, pass the build value through the Cloudflare Vite config into Worker `vars`. See [API discovery](seo.md#api-discovery) for an example.
- For D1, declare the `DB` binding in Wrangler and read it from `cloudflare:workers`. Keep bindings outside string env schemas. Call `createDb()` within the request to use the active binding. After changing bindings, regenerate `apps/web/worker-configuration.d.ts` by running `vp run cf:types` from `apps/web`.
- Check bootstrap diagnostics when env loading fails. See [Auth](auth.md#resolve-the-client-ip) for ingress trust and [Database](database.md) for migration targets.
