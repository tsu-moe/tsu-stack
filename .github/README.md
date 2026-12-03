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
- [Deployment](#deployment)
  - [Coolify](#coolify)
  - [Cloudflare Workers](#cloudflare-workers)
    - [Git-based CI/CD](#git-based-cicd)
  - [Dokploy](#dokploy)
  - [Deploying to other platforms](#deploying-to-other-platforms)
- [Environment variables](#environment-variables)
  - [Server](#server)
  - [Web](#web)
- [Merged Worker architecture](#merged-worker-architecture)
  - [Resource usage](#resource-usage)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Getting started

### Prerequisites

- Use the Node.js version pinned in [`.node-version`](../.node-version). CI reads the same file.
- Install Vite+ with `curl -fsSL https://vite.plus | bash` on macOS or Linux. On Windows, run `irm https://vite.plus/ps1 | iex`.
- Install pnpm 12 or newer with `vp install -g pnpm`.
- Use Docker for local PostgreSQL.

### Setup

Create your project with the [project generator](https://github.com/tsu-moe/tsu-stack/blob/main/tools/create-tsu-stack/README.md).

```bash
npm create tsu-stack@latest my-app -- --variant cloudflare
```

After guided local setup, start the app from your project directory.

```bash
cd my-app
vp run dev
```

If you skip guided local setup, use the commands the CLI prints to prepare your environment and database.

Before publishing a generated app, set its public identity, review its legal copy, and configure the crawler preferences you want to publish. See [Project identity](../.agents/seo.md#project-identity) and [Public discovery](../.agents/seo.md#public-discovery-and-agents).

### Keeping template changes

Generated projects include the `sync-template` skill. Use `$sync-template` with your coding agent to compare or apply updates from the matching tsu-stack branch. Review the numbered upstream changes and approve all or select a subset. Check `.tsu-stack.jsonc` for the commit used to create the project.

### Run PostgreSQL locally

Start the PostgreSQL development service, then run the Worker locally.

```bash
vp run db:dev:start
vp run dev
```

### Database migrations

Run `vp run db:migrate` against PostgreSQL. The migration uses the effective `DATABASE_URL` read by `packages/db/drizzle.config.ts`. Verify the database target before applying migrations.

## Tech stack

| Technology                                    | Role in the project                                                                                                                                                     | Alternatives and related tools                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [pnpm](https://pnpm.io/)                      | Manages workspace packages and shares dependency versions through catalogs.                                                                                             | npm, Yarn                                                                          |
| [Vite+](https://viteplus.dev/)                | Runs development, builds, tests, formatting, linting, and Git hooks.                                                                                                    | Turborepo, Nx, Vitest, Prettier, ESLint, husky, lint-staged, lefthook, tsdown, tsc |
| [TanStack Start](https://tanstack.com/router) | React framework with support for single-page apps, server rendering, incremental static regeneration, and TanStack Query. This variant uses the Cloudflare Vite plugin. | Next.js, Remix, React Router                                                       |
| [Paraglide.js](https://paraglide.dev/)        | Compiles translations for the web app.                                                                                                                                  | i18next, next-intl                                                                 |
| [Hono](https://hono.dev/)                     | Routes API requests on Node.js and Cloudflare Workers using web-standard APIs.                                                                                          | Express.js, Fastify, Elysia.js                                                     |
| [oRPC](https://orpc.dev/)                     | Defines typed API procedures and generates OpenAPI specs. [Scalar](https://scalar.com/) displays the API reference.                                                     | tRPC                                                                               |
| [Drizzle ORM](https://orm.drizzle.team/)      | Defines the database schema and provides typed queries.                                                                                                                 | Prisma, TypeORM                                                                    |
| [PostgreSQL](https://www.postgresql.org/)     | Stores relational data in the PostgreSQL variants.                                                                                                                      | MySQL, MariaDB                                                                     |
| [Better Auth](https://better-auth.com/)       | Handles self-hosted authentication and OAuth providers.                                                                                                                 | Auth.js                                                                            |
| [Docker](https://www.docker.com/)             | Runs containers for local development and deployment.                                                                                                                   | Podman                                                                             |
| [shadcn/ui](https://ui.shadcn.com/)           | Provides accessible React components that you can customize.                                                                                                            | Chakra UI, Material UI, Mantine UI                                                 |

## Deployment

This template deploys the TanStack Start frontend and Hono API as one Cloudflare Worker. The API is mounted at the subpath configured by `VITE_SERVER_URL`, which defaults to `/server`.

Prefer one public origin so the web app receives the auth cookie during server rendering. Set both public URLs with their base paths and preserve those paths in the proxy. For separate origins, configure Better Auth cookies, trusted origins, CORS, and `OPTIONS` forwarding. Test sign-in and OAuth in Safari. See [WebKit's tracking prevention guide](https://webkit.org/tracking-prevention/).

For apps under a subpath, serve `/robots.txt` at the domain root. To advertise one sitemap index for multiple apps, publish it at the root and reference it in `__root.tsx`. See [Google's robots.txt guide](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

If you add a nonce-based content security policy (CSP), verify hydration with the policy sent as a response header. See the TanStack issues on [duplicate hydration scripts](https://github.com/TanStack/router/issues/8550) and [nonce timing](https://github.com/TanStack/router/issues/8789).

### Coolify

This template is not configured for Coolify or Docker. Use the Node merged template when a container deployment is required.

### Cloudflare Workers

The Cloudflare Vite plugin and Worker entrypoint are included. Configure the runtime `DATABASE_URL` and apply PostgreSQL migrations before deploying. The Worker creates its database client through `createDb()` in the request path.

Use the same public origin for both URLs. For a web app mounted at `https://example.com/web`, set `VITE_WEB_URL` to that URL and `VITE_SERVER_URL` to `https://example.com/web/server`. Configure the public URLs for the build and runtime. Provide `BETTER_AUTH_SECRET` through the deploy job’s secret store.

For a manual deployment, run `vp exec wrangler login` from `apps/web`. Then build and deploy from the project root:

```bash
vp run build
vp run deploy
```

Varlock uploads schema-managed values as Worker variables and secrets. Before your first Varlock deploy, add any existing dashboard variables and secrets your app uses to the schema and supply their values to the deploy job. Varlock replaces the previous set. See [Varlock's Cloudflare guide](https://varlock.dev/integrations/cloudflare/).

#### Git-based CI/CD

Connect the project to [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and select the branch containing the Worker variant. Set the build command to `pnpm exec vp run build` and the deploy command to `pnpm exec vp run deploy`. Provide the deployment values in the Workers Builds environment. Verify the account, Worker, and database before enabling deploys that apply migrations.

### Dokploy

[Dokploy](https://dokploy.com) is not a deployment target for this Worker template. Use the Node merged template for Dokploy.

### Deploying to other platforms

This template is coupled to the Cloudflare Vite plugin and Workers runtime. Moving it to another platform requires adapting database access, bindings, the build adapter, and verified client-IP handling together.

> [!CAUTION]
> Changing only the Vite adapter is not sufficient. Runtime bindings and database connection behavior are part of the deployment contract.

Cloudflare supplies the client IP in `CF-Connecting-IP`. Verify the trust boundary for another ingress or Worker-to-Worker requests.

### Local production preview

Build with `vp run build`, then run `vp run preview` from `apps/web` to start the built Worker on port 4173. Pass `--port` to choose a different port. Use the same loopback URLs for the build and preview. Varlock loads preview values into local Worker bindings in memory. Use a disposable database.

## Environment variables

Continue to set `VITE_WEB_URL`, `VITE_SERVER_URL`, and optional `VITE_IMGPROXY_URL` under their existing names. Use HTTP or HTTPS base URLs with an optional mount path. Keep credentials, query strings, and fragments out of these URLs. `VITE_IMGPROXY_SIGNATURE` is public. Supply only a precomputed signature, `_`, or `insecure`.

The [Varlock schema](../.env.schema) defines the project settings. Copy the [local example](../.env.local.example) to `.env.local`, run `vp run auth:secret`, and put the generated value in `BETTER_AUTH_SECRET`. Exported variables override local values.

If you already have `packages/env/.env`, copy its settings into `.env.local`. Preserve your database URL and Better Auth secret. For Workers, also move settings from `apps/web/.dev.vars` and move that file out of the app before starting Vite. Start with a clean `apps/web/dist` directory to discard stale generated bindings. Use `vp exec varlock load --agent` to check the result.

### Server

For the Hono server, use the following environment variables:

| Variable Name          | Required | Default Value | Description                                                                                             |
| ---------------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| `VITE_SERVER_URL`      | ✅       | -             | Base URL for the server. May also include a subpath if needed, ex: `https://example.com/server`.        |
| `VITE_WEB_URL`         | ✅       | -             | Base URL for the web app. May also include a subpath if needed, ex: `https://example.com/web`.          |
| `BETTER_AUTH_SECRET`   | ✅       | -             | Secret key for Better-Auth. Generate with `vp run auth:secret`.                                         |
| `DATABASE_URL`         | ✅       | -             | PostgreSQL connection string.                                                                           |
| `ENABLE_OPEN_API_DOCS` | ❌       | `false`       | Publishes `/openapi.json` and `/docs` under the API base path. Pass the same value to build and deploy. |

### Web

For the web app, use the following environment variables:

| Variable Name             | Required | Default Value | Description                                                                                                                         |
| ------------------------- | -------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SERVER_URL`         | ✅       | -             | Base URL for the server. May also include a subpath if needed, ex: `https://example.com/server`.                                    |
| `VITE_WEB_URL`            | ✅       | -             | Base URL for the web app. May also include a subpath if needed, ex: `https://example.com/web`.                                      |
| `BETTER_AUTH_SECRET`      | ✅       | -             | Secret key for Better-Auth. Generate with `vp run auth:secret`.                                                                     |
| `DATABASE_URL`            | ✅       | -             | PostgreSQL connection string.                                                                                                       |
| `VITE_IMGPROXY_URL`       | ❌       | -             | URL for image optimization. You'll need to deploy your own [imgproxy](https://hub.docker.com/r/darthsim/imgproxy/) container first. |
| `VITE_IMGPROXY_SIGNATURE` | ❌       | `_`           | imgproxy signature path segment. Use `insecure` or a precomputed signature if your imgproxy setup requires it.                      |

## Merged Worker architecture

`apps/web/src/routes/server/$.ts` forwards the API subpath to the Hono app exported by `apps/server`. Cloudflare owns the network listener, so `apps/server` is an internal package rather than a separately deployed service.

Keep `VITE_SERVER_URL` on the same public origin as `VITE_WEB_URL` and include the API subpath, for example `https://example.com/server`. Supply required values to the deploy job and match its public URLs to the build.

### Resource usage

Web rendering and API traffic share one Worker deployment and its limits. Better Auth rate limits use the database for shared enforcement, while log-ingestion and readiness limits are intentionally lightweight and isolate-local. Add a Cloudflare edge rule when those operational endpoints need a global abuse boundary.

## Contributing

For web changes, check where the code belongs and when to move it into a shared layer. See the [project organization guide](../.agents/organization.md).

Check whether to open an issue before you start work. See the [contributing guide](CONTRIBUTING.md).

Fork the repository, commit your changes, and push them to your fork. Then open a pull request. For help with your first pull request, see this [GitHub pull request tutorial](https://www.freecodecamp.org/news/how-to-make-your-first-pull-request-on-github-3).

Report bugs in GitHub issues. You can also star or share the repository.

## Acknowledgements

This repository builds on [mugnavo/cove-monorepo](https://github.com/mugnavo/cove-monorepo).

## License

The project uses the [MIT License](../LICENSE).
