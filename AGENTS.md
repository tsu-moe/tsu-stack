# tsu-stack

Full-stack TypeScript monorepo with TanStack Start, Hono, oRPC, Drizzle, Better Auth, and Paraglide.js. Use the [README](.github/README.md) for the current variant's setup and deployment.

Use Vite+ with the pinned pnpm workspace (`vp` for scripts and packages, `vpx` for one-off CLIs). Use `vp run check` for workspace validation and `vp run build` for a workspace build.

Verify changed behavior in proportion to risk. Reuse sufficient coverage and start with the smallest check that can catch a meaningful regression.

Ask about agent guidance only when the requested work conflicts with an existing convention in `AGENTS.md` or `.agents/`. Explain the conflict and wait for confirmation unless the user already explicitly resolved it. Proceed with routine changes and new conventions without prompting. Edit agent guidance when the user explicitly requests or approves the change.

- [Project organization](.agents/organization.md) for file ownership, layers, and imports.
- Follow the [code comment policy](.agents/comments.md) when editing source.
- [Workflow](.agents/workflow.md) for skills, verification, and operational approvals.
- [Testing](.agents/testing.md) for test selection and assertion quality.
- [Route SEO and agent discovery](.agents/seo.md) for public pages, metadata, and API discovery.
- [Implementation guides](.agents/end-to-end-features.md) for web, API, and platform work.
- [Scaffolding CLI](.agents/cli.md).
