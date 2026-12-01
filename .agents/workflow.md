# Workflow

Use `vp run dev` to start the workspace. Before substantial work, run `vpx @tanstack/intent@latest list` and load the installed skills relevant to the task. See [Vite+](vite-plus.md) for tool usage.

## Changes and validation

- Keep project documentation accurate. For changes to `AGENTS.md` or `.agents/`, follow the [repository guidance policy](../AGENTS.md). Ask only when the request conflicts with an existing convention and the user has yet to resolve the conflict.
- Start with the narrowest relevant [verification](testing.md). Inspect only affected tests and configuration. For Markdown-only changes, check the edited files with `vp fmt --check <files>`. For code or config, use the relevant file or package check. When fixes are needed, use `vp check --fix` in the owning package or `vp run -w fix` for workspace-wide fixes.
- From the owning package, filter unit tests with `vp test <file>` or use `vp run test:unit` when the full package lane is needed. From `apps/web`, use `vp exec playwright test <spec>` for a focused browser check and `vp exec playwright install chromium` if Chromium is missing.
- Broaden local validation for shared infrastructure, dependency or public contract changes, multiple affected packages, a wider issue exposed by a focused check, or an explicit requirement. Use `vp run check` for workspace validation and the root `vp run test:unit:run` or `vp run test:e2e:run` for broader coverage when needed. Keep required checks for critical changes. CI uses `vp run check`, including Fallow, and runs the workspace unit lane.
- Rerun checks affected by fixes or changed inputs, or to diagnose a failure. Reuse applicable passing results. Skip unrelated builds, suites, and browser runs. Verify relevant generated output and use commit hooks as a backstop.
- Use `vpr fallow` for focused [layer refactors](organization.md#choose-a-layer) and cleanup analysis. Review findings against dynamic usage, entry points, generated files, and package boundaries before changing code. Keep Fallow pinned to an exact version in the root script.
- Report the behavior changed, checks actually run and their results, and anything important still unverified. Keep routine reports brief.

## Git

- Use Conventional Commits and choose the type that describes the change's purpose, such as `feat`, `fix`, `perf`, `refactor`, or `docs`. Use task-based branch prefixes such as `feat/` and `fix/`.
- Make each commit independently reviewable. Group related code, tests, and supporting docs in the same commit. Split unrelated features, fixes, performance improvements, and refactors into separate commits, even when they touch the same file. Review the staged diff before each commit.

## Operations with side effects

Use disposable local resources for build, test, and smoke validation. Verify the effective database before starting the app. Get explicit approval before changing an existing database.

- Node.js production startup can apply pending migrations. If the variant ships Compose, `vp run docker:up` and `vp run docker:up:build` can run the migrator. Verify the Docker context, Compose project, and database before starting Compose.
- For Workers, verify the active environment and resource bindings before starting Vite dev or preview. Configured remote bindings can access real resources. Follow the [migration procedure for the current database](database.md#migrate-existing-and-remote-databases) before deploying.

Treat remote Wrangler mutations, provisioning, deployment, and release as operational work. Resolve the actual environment and get explicit approval for the action and target before running the command. Include migrations or publication triggered by the command in that approval. Follow [Human decisions](choice-flows.md).

See [Database](database.md) for local migrations, [End-to-end features](end-to-end-features.md) for implementation order, and [Human decisions](choice-flows.md) when the next step depends on the user.
