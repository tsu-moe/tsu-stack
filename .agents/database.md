# Database

Prefer text columns with a string-union type via Drizzle’s `$type<Type>()`. Keep persistence-only values with the schema and import shared domain values from [Core](core.md). Validate at I/O boundaries and enforce storage-critical invariants with database constraints. In PostgreSQL, document the reason for a native enum beside the schema.

## Schema changes and local migrations

Check the dialect, schema entry, and migration directory in [Drizzle config](../packages/db/drizzle.config.ts). After a schema change, run `vp run db:generate` and review the SQL. Use reviewed migrations for existing databases.

- **PostgreSQL.** Validate against a disposable database with `vp run db:migrate`. Use `vp run db:push` to apply schema changes directly to disposable databases. Resolve the effective `DATABASE_URL` under the command's environment. Varlock gives an exported value precedence over `.env.local`. Check CLI and connection overrides. Report only the host, port, and database name.
- **D1.** Validate with `vp run db:migrate:local --persist-to <new-directory>`. Use the same persistence directory when inspecting the test database. Wrangler's default local state persists across runs and can contain existing data.

For local PostgreSQL, verify that the endpoint belongs to the intended instance. A loopback address can reach a tunnel, proxy, or unrelated server. With `vp run db:dev:start`, check the Docker context, Compose project, and published port. Compose state persists across stops. Use a fresh database for disposable validation. Verify the target before opening `vp run db:studio`, which permits writes.

## Migrate existing and remote databases

Get explicit user approval before migrating an existing or remote database, including through a loopback tunnel. Approval must cover the target and the actual operation, including schema push if requested. Follow [Human decisions](choice-flows.md).

- For the PostgreSQL Worker, apply reviewed migrations before deploying. The Worker creates its database client with `createDb()` on the request path and reads the server-side `DATABASE_URL`.
- Before running `vp run db:migrate:remote` for D1, verify the Cloudflare account, effective Worker environment, and the `DB` binding's database name and ID. Check the app-local Wrangler config, inherited settings such as `CLOUDFLARE_ENV`, and CLI flags. The D1 `vp run deploy` command applies remote migrations before publishing the Worker. Verify both targets and include both operations in the approval.

Keep connection strings, credentials, tokens, and environment dumps out of output.

## Better Auth tables

Change the [Better Auth config](../packages/auth/src/server/auth.ts), run `vp run auth:generate`, and inspect the [generated auth schema](../packages/db/src/schema/auth.schema.ts). The [database scripts](../packages/db/package.json) select the auth entry point for the active variant. Keep the generated schema consistent with the dialect's migration history. D1 uses the SQLite provider with millisecond integer timestamps and SQLite booleans.

Keep the main `defineRelations()` graph in the [database relations module](../packages/db/src/schema/relations/db.relation.ts). Merge Better Auth's generated `defineRelationsPart()` after it. Import tables through the database package's `/schema` export. Narrow generated JSON fields at the application read boundary. Put constraints Better Auth cannot express in a separate schema or the owning authenticated transaction. See [Auth](auth.md) for client inference and session behavior.
