# **Contributing**

Open an issue to discuss major changes before starting work. For routine fixes, open a pull request directly.

## Commit Conventions

We use a simplified version of [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

- this also applies to PRs

## Scaffolding CLI

Changes to `tools/create-tsu-stack` must preserve prompt/flag parity, immutable source resolution, staging-directory safety, and the allowlisted identity-transformation contract. Run:

```bash
cd tools/create-tsu-stack
vp check --fix
vp run test:unit
vp run pack:check
```

See [`.agents/cli.md`](../.agents/cli.md) for template compatibility, smoke coverage, adding variants, first-publication bootstrap, trusted-publisher configuration, and release recovery.

The scaffold workflow builds the generated app and checks the web entry page, API liveness,
and migration packaging for the merged Node variant. To
run the same production smoke locally, prepare a disposable database and build
the variant with the loopback URLs and fixture settings from
[`ci.yml`](workflows/ci.yml). Set `PLAYWRIGHT_PRODUCTION_VARIANT` to the
generated variant and run `vp exec playwright test` from `apps/web`.

Maintainers release the package from a clean, current `main` with `vp run release [version]`. This validates the package, creates a release commit and annotated tag, then atomically pushes explicit `origin` refs; it does not require a branch upstream. A failed final push can be fixed and resumed by rerunning the command. The command changes Git and remote state, so it must not be used as local validation. The tag workflow publishes through npm trusted publishing; contributors and Renovate branches never publish packages or create release tags.

## Browser tests

The starter smoke checks that the entry page serves HTML. If your app starts on a different route, set `PLAYWRIGHT_ENTRY_PATH` to a path relative to the web base URL, such as `welcome`. Use role-based locators for tests you add for your app's workflows.

## Pull Request Process

Run `vp run check` from the workspace root before opening a pull request. The command includes the Fallow dead-code and duplication scan used by CI.

Open a pull request with a summary of the change and how you verified it. Link any related issue so reviewers can follow the discussion.

## Issue Report Process

1. Go to the project's issues.
2. Select the template that better fits your issue.
3. Read the instructions carefully and write within the template guidelines.
4. Create a reproduction repository, if necessary.
5. Submit it and wait for support.
