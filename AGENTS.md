# Project conventions

Full-stack TypeScript monorepo with TanStack Start, Hono, oRPC, Drizzle, Better Auth, and Paraglide.js. Use the [README](.github/README.md) for the current variant's setup and deployment.

Use Vite+ with the pinned pnpm workspace (`vp` for scripts and packages, `vpx` for one-off CLIs). Use `vp run check` for workspace validation and `vp run build` for a workspace build.

Verify changed behavior in proportion to risk. Reuse sufficient coverage and start with the smallest check that can catch a meaningful regression.

When a proposed implementation, code style, or organization materially conflicts with documented guidance, name the rule and ask whether to follow it, make a one-time exception, or update it. Wait for any unresolved decision before taking the conflicting path. A direct request for a specific convention change counts as approval. Update the owning guide when the user approves a lasting change.

- [Project organization](.agents/organization.md) for file ownership, layers, and imports.
- Follow the [code comment policy](.agents/comments.md) when editing source.
- [Workflow](.agents/workflow.md) for skills, verification, and operational approvals.
- [Testing](.agents/testing.md) for test selection and assertion quality.
- [Route SEO and agent discovery](.agents/seo.md) for public pages, metadata, and API discovery.
- [Implementation guides](.agents/end-to-end-features.md) for web, API, and platform work.
