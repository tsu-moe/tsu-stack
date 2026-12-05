# Environment variables

Use guided CLI setup to generate `.env.local`, or follow the [manual setup instructions](../.github/README.md#environment-variables). The [Varlock schema](../.env.schema) declares defaults, validation, and sensitivity. Exported variables take precedence over local files.

- Edit `.env.schema` and run `vp run env:types`. Tag application keys with `@tag(app)` so the loaders include them. Update the [configuration reference](../.github/README.md#environment-variables) when operators need to change a setting.
- Read typed config from `varlock/env`. Keep database and Better Auth credentials sensitive and behind server-only imports. Browser code reads approved Varlock values. Vite exposes its built-in flags and leaves app config to Varlock. The schema validates the public `VITE_*` URLs before build or startup. The pinned Varlock patch withholds invalid URL values from diagnostics. In Vite config and prerender startup, read dynamic flags from Varlock's normalized `process.env` values.
- For Docker, pass public build inputs as build arguments and supply production credentials at runtime. Build fixtures use a disposable loopback database URL. Use BuildKit secret mounts for build steps that need credentials. Keep real secrets out of build arguments and test fixtures.
- For Workers, use the Varlock Cloudflare Vite plugin and `varlock-wrangler deploy`. Give the deploy job all schema-managed values. Move existing `.dev.vars` values into `.env.local` for local development.
- Keep D1's `DB` binding in Wrangler. Read the active binding from `cloudflare:workers` by calling `createDb()` within the request. Regenerate binding types with `vp run cf:types` from `apps/web`.
- To diagnose a load failure, use `vp exec varlock load --agent`. Check [Auth](auth.md#resolve-the-client-ip) for ingress trust and [Database](database.md) for migration targets.
