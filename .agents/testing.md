# Testing

## Choose the smallest useful check

Before adding a test, ask what contract changed, what realistic regression could occur, and whether a nearby test already catches it. Reuse sufficient coverage. Add no test when behavior is unchanged or an existing check proves the change. Make the decision without a written plan for routine work.

Start with existing formatting, lint, type, or build checks when sufficient. Escalate only as needed to a focused unit test for isolated logic, a direct module or oRPC procedure call for application contracts, an integration test for real component interactions, or a browser test for a critical user workflow that depends on browser behavior. Cover each guarantee once unless another layer exposes a different failure mode.

- **Low risk.** For copy, styling, renames, and docs, use relevant existing checks. Add a test only for a changed behavior that needs one.
- **Moderate risk.** For business logic, utilities, API changes, and bug fixes, cover the realistic regression with a small number of focused behavioral cases.
- **High risk.** For auth, permissions, persistence, data integrity, security, and complex state, verify the important failure modes. Exercise allowed and denied access for the affected authorization boundary. Use a disposable database and read back the result when storage behavior is the contract.

Use fuzzing, property-based testing, mutation testing, or formal methods only when the risk or complexity calls for evidence that ordinary targeted tests cannot provide at reasonable cost.

## Write assertions that catch defects

For each new test, ask what plausible defect would make it fail. Prefer a few independent expectations using explicit results, small examples, domain invariants, or observable outcomes. Derive expected results from the contract without reusing the implementation's calculation.

Avoid tautologies, bare truthiness or definedness without a contract, trivial delegation, framework guarantees, duplicate cases, private implementation details, and mock-interaction checks that miss the behavior. Use table rows for distinct outcomes and choose matchers by the guarantee they establish.

For shared behavior, assert stable contracts such as required tags, media types, status codes, and sitemap entries matching canonical URLs. Keep tests for specific content with its owner. Cover enabled and disabled states when a setting changes the public contract.

## Placement and fixtures

- Put `<source>.test.ts` in the nearest `src/**/__tests__/`. Reuse the owning package's unit lane for direct calls and integration tests that run without a browser. If a package needs its first unit lane, set `test.include` in its Vite+ config and expose `"test:unit": "vp test"` to the root runner.
- Put browser specs in `__e2e__/**/*.spec.ts`. Use role-based locators for user workflows and assert stable behavior. Set `PLAYWRIGHT_ENTRY_PATH` relative to `baseURL` to set the entry route for the same-origin HTML smoke check.
- Reuse small typed fixtures and existing helpers. Keep exercised components real and stub external I/O or nondeterminism at their boundaries. Prefer disposable local services or sanitized provider fakes. When only a real provider can prove the behavior, use a separate sandbox lane with dedicated credentials, isolated resources, rate limits, and cleanup. Keep secrets and personal data out of fixtures.
- For PostgreSQL, prefer the project's Compose service when available. Check the container engine and verify the database target. Record whether the service was running before `vp run db:dev:start` and stop it with `vp run db:dev:stop` only if this run started it. Use a separate test database with existing migrations as needed. Use a local instance if Compose is unavailable.
- For D1, use a new local persistence directory for migrations. Point the test binding at the same local persistence directory.

## Production smoke

Check the production behaviors the project ships. Cover raw HTML, any public discovery endpoints, API liveness, and runtime packaging. Use the project's Playwright configuration or CI workflow to find the applicable tests and commands.

Build and run with the same loopback `VITE_WEB_URL` and `VITE_SERVER_URL` values and disposable data. For split Node apps, use the configured API port. For Workers, load preview values through Varlock and verify that all database bindings point to local fixtures.
