# Testing

## Choose the smallest useful check

Identify the changed contract and a realistic regression. Reuse sufficient coverage. Add a test when existing checks miss a changed behavior. Make routine decisions without a written plan.

Start with formatting, lint, type, or build checks when sufficient. Use unit tests for isolated logic, direct module or [oRPC calls](orpc.md#testing) for contracts, integration tests for component interactions, and browser tests for critical workflows that require browser behavior. Cover each guarantee once unless another layer exposes a different failure mode.

Call the owner of a business rule directly. Check a representative success and the failure that changes the outcome. Use an HTTP test for behavior that depends on routing, status, headers, or serialization.

- **Low risk.** For copy, styling, renames, and docs, use relevant existing checks. Add a test only for a changed behavior that needs one.
- **Moderate risk.** For business logic, utilities, API changes, and bug fixes, cover the realistic regression with a small number of focused behavioral cases.
- **High risk.** For auth, permissions, persistence, data integrity, security, and complex state, verify the important failure modes. Exercise allowed and denied access for the affected authorization boundary. Use a disposable database and read back the result when storage behavior is the contract.

Use fuzzing, property-based testing, mutation testing, or formal methods only when the risk or complexity calls for evidence that ordinary targeted tests cannot provide at reasonable cost.

## Write assertions that catch defects

Use a few independent assertions that would fail on a realistic defect. Derive expected results from the contract without reusing the implementation's calculation.

Avoid tautologies, bare truthiness or definedness without a contract, trivial delegation, framework guarantees, duplicate cases, private implementation details, and mock-interaction checks that miss the behavior. Use table rows for distinct outcomes and choose matchers by the guarantee they establish.

For shared behavior, assert stable contracts such as required tags, media types, status codes, and sitemap entries matching canonical URLs. Keep tests for specific content with its owner. Cover enabled and disabled states when a setting changes the public contract.

## Placement and fixtures

- Put `<source>.test.ts` in the nearest `src/**/__tests__/`. Reuse the owning package's unit lane for direct calls and integration tests that run without a browser. If a package needs its first unit lane, set `test.include` in its Vite+ config and expose a `test:unit` script that runs `vp test` with any required package setup.
- For HTTP tests, import the smallest router or app factory once and create fresh state for each case that needs it. Pass test configuration as inputs. Reserve a cold import or module cache reset for behavior that depends on startup.
- Start a real process when its invocation, configuration loading, or packaging is part of the contract. Use a representative smoke check at that boundary. Exercise the remaining behavior through direct calls. Set a subprocess timeout below the test timeout and report process errors before checking the exit code.
- Put browser specs in `__e2e__/**/*.spec.ts`. Use role-based locators for user workflows and assert stable behavior. To smoke-test HTML at a different entry, set `PLAYWRIGHT_ENTRY_PATH` relative to `baseURL`, such as `welcome`.
- Reuse small typed fixtures and existing helpers. Keep exercised components real and stub external I/O or nondeterminism at their boundaries. Prefer disposable local services or sanitized provider fakes. When only a real provider can prove the behavior, use a separate sandbox lane with dedicated credentials, isolated resources, rate limits, and cleanup. Keep secrets and personal data out of fixtures.
- For PostgreSQL, prefer the project's Compose service when available. Check the container engine and verify the database target. Record whether the service was running before `vp run db:dev:start` and stop it with `vp run db:dev:stop` only if this run started it. Use a separate test database with existing migrations as needed. Use a local instance if Compose is unavailable.
- For focused D1 database tests, follow the [local migration workflow](database.md#schema-changes-and-local-migrations) and point the test binding at that persistence directory.

## Diagnose a timeout

Measure setup, the action under test, and cleanup separately. For a build-only failure, reproduce the CPU limit and competing build work when possible. Check whether a smaller import, a reusable fixture, or existing coverage can remove the expensive step. Change a timeout only when the necessary work exceeds the current limit in a representative environment. Scope the change to that test, setup hook, or subprocess.

## Production smoke

Cover raw HTML, published discovery endpoints, API liveness, and runtime packaging. Open [Playwright config](../apps/web/playwright.config.ts) for `PLAYWRIGHT_PRODUCTION_VARIANT`, `testDir`, and variant startup commands. Run the applicable specs from `apps/web`.

Run the full suite in CI. Use image builds to verify the image's packaging and required startup behavior when deployment already requires passing CI for the exact revision. Keep an equivalent pre-deploy test gate for revisions deployed directly.

Build and run with the same loopback `VITE_WEB_URL` and `VITE_SERVER_URL` values and disposable data. For split Node apps, use the configured API port. For Workers, load preview values through Varlock and verify that all database bindings point to local fixtures.

For D1 production smoke, run `vp run db:migrate:local` from the root of a disposable generated project before Playwright. Use the default persistence directory, `apps/web/.wrangler/state`, which Worker preview reads.
