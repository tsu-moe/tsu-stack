<h1 align="center">
    <img width="120" height="120" src="https://github.com/tsu-moe/tsu-stack/blob/main/apps/web/public/logo192.png?raw=true" alt="tsu!stack Logo"><br>
    <a href="https://tsu-stack.tsu.moe/">tsu!stack</a>
</h1>

<p align="center">
   <img src="https://img.shields.io/github/license/tsu-moe/tsu-stack" alt="License badge">
   <img src="https://img.shields.io/github/last-commit/tsu-moe/tsu-stack" alt="Last commit badge">
   <img src="https://img.shields.io/github/stars/tsu-moe/tsu-stack?style=flat" alt="GitHub stars badge">
   <img src="https://img.shields.io/github/forks/tsu-moe/tsu-stack?style=flat" alt="GitHub forks badge">
   <img src="https://img.shields.io/github/issues/tsu-moe/tsu-stack" alt="GitHub issues badge">
   <img src="https://img.shields.io/github/issues-pr/tsu-moe/tsu-stack" alt="GitHub pull requests badge">
   <img src="https://komarev.com/ghpvc/?username=tsu-moe-tsu-stack&label=views&color=blue&style=flat" alt="Repo views badge">
</p>

<p align="center">
  Vite Plus (Vite+) TanStack Start monorepo with shadcn/ui, Paraglide.js (i18n), Hono, oRPC, drizzle-orm, and Better Auth. 🐋 Dockerized and opinionated. Compatible with the ⛅ Cloudflare Workers workerd runtime with a few tweaks.
</p>

<p align="center">
  <img src="https://github.com/tsu-moe/tsu-stack/blob/main/apps/web/public/og/index.png?raw=true" alt="tsu!stack Screenshot" width="800" height="420">
</p>

<p align="center">
  <strong>✨ Live Demo Deployments ✨</strong><br />
  <a href="http://tsu-stack.tsu.moe" target="_blank">Dockerfile (Coolify)</a><br>
  <a href="http://tsu-stack-coolify.tsu.moe" target="_blank">Docker Compose (Coolify)</a><br>
  <a href="http://tsu-stack-merged.tsu.moe" target="_blank">Merged Web + Server with Dockerfile (Coolify)</a> | <a href="https://github.com/tsu-moe/tsu-stack/tree/variant/merged" target="_blank">see branch</a><br>
  <a href="https://tsu-stack.tsu-moe.workers.dev" target="_blank">Merged Web + Server (Cloudflare Workers)</a> | <a href="https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare" target="_blank">see branch</a>
</p>

## Table of contents

- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Setup](#setup)
  - [Keeping template changes](#keeping-template-changes)
  - [Run PostgreSQL locally](#run-postgresql-locally)
  - [Database migrations](#database-migrations)
- [Tech stack](#tech-stack)
- [Environment variables](#environment-variables)
  - [Required variables](#required-variables)
  - [Manual local setup](#manual-local-setup)
  - [Optional overrides](#optional-overrides)
- [Deployment](#deployment)
  - [Coolify](#coolify)
  - [Cloudflare Workers](#cloudflare-workers)
  - [Dokploy](#dokploy)
  - [Deploying to other platforms](#deploying-to-other-platforms)
- [Merged application architecture](#merged-application-architecture)
  - [Resource usage](#resource-usage)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Getting started

### Prerequisites

- Use the Node.js version pinned in [`.node-version`](../.node-version). Vite+ uses the same pin in Docker, and CI reads the same file.
- Install Vite+ with `curl -fsSL https://vite.plus | bash` on macOS or Linux. On Windows, run `irm https://vite.plus/ps1 | iex`.
- Install pnpm 12 or newer with `vp install -g pnpm`.
- Use Docker for local PostgreSQL and Compose deployments.

### Setup

Create your project with the [project generator](https://github.com/tsu-moe/tsu-stack/blob/main/tools/create-tsu-stack/README.md).

```bash
npm create tsu-stack@latest my-app -- --variant merged
```

After guided local setup, start the app from your project directory.

```bash
cd my-app
vp run dev
```

If you skip guided local setup, follow the steps the CLI prints to prepare your environment and database.

Before publishing a generated app, set its public identity, review its legal copy, and configure the crawler preferences you want to publish. See [Project identity](../.agents/seo.md#project-identity) and [Public discovery](../.agents/seo.md#public-discovery-and-agents).

### Keeping template changes

Generated projects include the `sync-template` skill. Use `$sync-template` with your coding agent to compare or apply updates from the matching tsu-stack branch. Review the numbered upstream changes and approve all or select a subset. Check `.tsu-stack.jsonc` for the commit used to create the project.

### Run PostgreSQL locally

To run the full stack in Docker, copy the environment example and set the values for your deployment. Compose builds the database URL from `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`.

```bash
cp .env.docker.example .env.docker # And set environment variables as needed
vp run docker:up
vp run docker:up:build # OR: force a rebuild when you make changes to the code
```

### Database migrations

Run `vp run db:migrate` against PostgreSQL. The migration uses the effective `DATABASE_URL` read by `packages/db/drizzle.config.ts`. Verify the database target before applying migrations.

## Tech stack

| Technology                                    | Role in the project                                                                                                                                | Alternatives and related tools                                                     |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [pnpm](https://pnpm.io/)                      | Manages workspace packages and shares dependency versions through catalogs.                                                                        | npm, Yarn                                                                          |
| [Vite+](https://viteplus.dev/)                | Runs development, builds, tests, formatting, linting, and Git hooks.                                                                               | Turborepo, Nx, Vitest, Prettier, ESLint, husky, lint-staged, lefthook, tsdown, tsc |
| [TanStack Start](https://tanstack.com/router) | React framework with support for single-page apps, server rendering, incremental static regeneration, and TanStack Query. This variant uses Nitro. | Next.js, Remix, React Router                                                       |
| [Paraglide.js](https://paraglide.dev/)        | Compiles translations for the web app.                                                                                                             | i18next, next-intl                                                                 |
| [Hono](https://hono.dev/)                     | Routes API requests on Node.js and Cloudflare Workers using web-standard APIs.                                                                     | Express.js, Fastify, Elysia.js                                                     |
| [oRPC](https://orpc.dev/)                     | Defines typed API procedures and generates OpenAPI specs. [Scalar](https://scalar.com/) displays the API reference.                                | tRPC                                                                               |
| [Drizzle ORM](https://orm.drizzle.team/)      | Defines the database schema and provides typed queries.                                                                                            | Prisma, TypeORM                                                                    |
| [PostgreSQL](https://www.postgresql.org/)     | Stores relational data in the PostgreSQL variants.                                                                                                 | MySQL, MariaDB                                                                     |
| [Better Auth](https://better-auth.com/)       | Handles self-hosted authentication and OAuth providers.                                                                                            | Auth.js                                                                            |
| [Docker](https://www.docker.com/)             | Runs containers for local development and deployment.                                                                                              | Podman                                                                             |
| [shadcn/ui](https://ui.shadcn.com/)           | Provides accessible React components that you can customize.                                                                                       | Chakra UI, Material UI, Mantine UI                                                 |

## Environment variables

The web app and API share the [Varlock schema](../.env.schema). Guided setup creates a gitignored `.env.local`. Exported variables override values in that file.

### Required variables

These requirements apply to the `merged` variant. The build and startup commands manage `IS_BUILD`. Leave it out of `.env.local` and deployment settings.

| Variable             | Local development              | Production runtime | Builds and tests   |
| -------------------- | ------------------------------ | ------------------ | ------------------ |
| `DATABASE_URL`       | **Required**                   | **Required**       | Loopback URL       |
| `BETTER_AUTH_SECRET` | **Required**                   | **Required**       | Placeholder secret |
| `VITE_SERVER_URL`    | `http://localhost:3000/server` | **Required**       | Local default      |
| `VITE_WEB_URL`       | `http://localhost:3000`        | **Required**       | Local default      |

Use the same public base URLs for the deployment build and runtime. Public URLs use HTTP or HTTPS and can include a mount path. Leave out credentials, query strings, and fragments.

### Manual local setup

If you skipped guided setup, create `.env.local` at the project root.

1. Set `DATABASE_URL` to your PostgreSQL connection URL. With the bundled database, use `postgresql://postgres:changeme@localhost:5432/<database-name>`. Match `<database-name>` to `POSTGRES_DB` in the [development Compose file](../packages/db/docker-compose.dev.yaml).
2. Run `vp run auth:secret`. Set `BETTER_AUTH_SECRET` to the generated value. The secret must be at least 32 characters.
3. Run `vp exec varlock load --agent` to validate your configuration.

### Optional overrides

| Variable                        | Default       | Purpose                                                                                                           |
| ------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                      | `development` | Runtime mode. Accepts `development`, `production`, or `test`.                                                     |
| `BETTER_AUTH_TRUSTED_IP_HEADER` | Unset         | Header a trusted ingress overwrites with one validated client IP. Leave unset if requests can bypass the ingress. |
| `VITE_IMGPROXY_URL`             | Unset         | Public imgproxy base URL. imgproxy is disabled when unset.                                                        |
| `VITE_IMGPROXY_SIGNATURE`       | `_`           | Public imgproxy signature path segment. Accepts `_`, `insecure`, or a precomputed signature.                      |
| `ENABLE_OPEN_API_DOCS`          | `false`       | Publishes `/openapi.json` and `/docs` under the API base path. Match the build and runtime values.                |
| `SOURCE_COMMIT`                 | `unknown`     | Commit SHA of the deployed build.                                                                                 |

## Deployment

This template mounts the Hono API inside the TanStack Start application. Deploy one web service on port `3000`; the API is available at the subpath configured by `VITE_SERVER_URL`, which defaults to `/server`.

Prefer one public origin so the web app receives the auth cookie during server rendering. Set both public URLs with their base paths and preserve those paths in the proxy. For separate origins, configure Better Auth cookies, trusted origins, CORS, and `OPTIONS` forwarding. Test sign-in and OAuth in Safari. See [WebKit's tracking prevention guide](https://webkit.org/tracking-prevention/).

For apps under a subpath, serve `/robots.txt` at the domain root. To advertise one sitemap index for multiple apps, publish it at the root and reference it in `__root.tsx`. See [Google's robots.txt guide](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

If you add a nonce-based content security policy (CSP), verify hydration with the policy sent as a response header. See the TanStack issues on [duplicate hydration scripts](https://github.com/TanStack/router/issues/8550) and [nonce timing](https://github.com/TanStack/router/issues/8789).

### Coolify

For Dockerfile builds, configure the public URLs at build time and runtime. Set the Build time scope of `DATABASE_URL` and `BETTER_AUTH_SECRET` to **Not available during build** and leave them available at runtime. The Compose definition already passes the database and auth credentials at runtime. See [Coolify environment variable scopes](https://coolify.io/docs/applications/configuration/environment-variables#build-and-runtime-scope).

1. When creating a new application in Coolify, select "Private Repository (with GitHub App)" and select your repository with your tsu-stack app.
2. Next, change the "Build Pack" to "Docker Compose" and set the "Docker Compose Location" to `/docker-compose.coolify.yaml`.
3. Assign the public domain to the `web` service on port `3000`. Route the configured API subpath to that same service.
4. Set the required [environment variables](#environment-variables), including generated database and auth secrets.
5. Deploy the application.

> [!CAUTION]
> Keep `Strip Prefixes` disabled. TanStack Start and Hono must receive the configured path so `/server` routes correctly.

### Cloudflare Workers

For a Worker deployment, start with the [PostgreSQL Worker](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare) or [D1 Worker](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare-d1) template. Each includes the appropriate adapter, database access, environment bindings, and client-IP handling.

### Dokploy

[Dokploy](https://dokploy.com) can deploy the merged application with `apps/web/Dockerfile` and the repository root as its build context. Use the `production` target, expose port `3000`, and route both the web URL and API subpath to this one service.

Set `VITE_SERVER_URL` and `VITE_WEB_URL` as **Build Time Arguments** and runtime variables. Also set the public imgproxy values if you use imgproxy. Put `DATABASE_URL` and `BETTER_AUTH_SECRET` in the runtime **Environment Variables**.

Varlock supplies disposable credentials during Docker builds and validates production credentials at startup. Rebuild when the public URLs change. If you add a build step that requires sensitive input, use a [BuildKit secret mount](https://docs.docker.com/build/building/secrets/) for that step.

### Deploying to other platforms

TanStack Start uses [Nitro](https://nitro.build) as its server engine. Choose a Node-compatible Nitro deployment target that supports this template's PostgreSQL connection and Node APIs.

> [!CAUTION]
> Changing only the Nitro preset does not make the full stack edge-compatible. Database connections, environment bindings, and runtime-specific APIs must also match the target.

Set `BETTER_AUTH_TRUSTED_IP_HEADER` only when the ingress overwrites that header with one verified IP and clients cannot reach the app directly.

## Merged application architecture

`apps/web/src/routes/server/$.ts` forwards the API subpath to the Hono app exported by `apps/server`. TanStack Start owns the network listener. The Nitro build includes PostgreSQL migrations and applies pending migrations at startup.

Keep `VITE_SERVER_URL` on the same public origin as `VITE_WEB_URL` and include the API subpath, for example `https://example.com/server`. Supply the public URLs during the build and at runtime. The database URL and auth secret are runtime credentials.

### Resource usage

One service reduces idle memory and deployment coordination. Web rendering and API traffic share the same process and scaling boundary, so heavy API traffic can also consume capacity needed by the frontend. Split them only when independent scaling is worth the extra service and routing complexity.

## Contributing

For web changes, check where the code belongs and when to move it into a shared layer. See the [project organization guide](../.agents/organization.md).

Check whether to open an issue before you start work. See the [contributing guide](CONTRIBUTING.md).

Fork the repository, commit your changes, and push them to your fork. Then open a pull request. For help with your first pull request, see this [GitHub pull request tutorial](https://www.freecodecamp.org/news/how-to-make-your-first-pull-request-on-github-3).

Report bugs in GitHub issues. You can also star or share the repository.

## Acknowledgements

This repository builds on [mugnavo/cove-monorepo](https://github.com/mugnavo/cove-monorepo).

## License

The project uses the [MIT License](../LICENSE).
