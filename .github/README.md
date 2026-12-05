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
  Vite Plus (Vite+) TanStack Start monorepo with shadcn/ui, Paraglide.js (i18n), Hono, oRPC, drizzle-orm, and Better Auth. 🐋 Dockerized and opinionated. Compatible with the ⛅ Cloudflare Workers workerd runtime.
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
  - [Running PostgreSQL variants with Docker locally](#running-postgresql-variants-with-docker-locally)
  - [Database migrations](#database-migrations)
- [Tech stack](#tech-stack)
- [Environment variables](#environment-variables)
  - [Required variables](#required-variables)
  - [Manual local setup](#manual-local-setup)
  - [Optional overrides](#optional-overrides)
- [Deployment](#deployment)
  - [Coolify](#coolify)
    - [Option 1: separate Dockerfiles](#option-1-separate-dockerfiles)
      - [Server deployment](#server-deployment)
      - [Web deployment](#web-deployment)
    - [Option 2: Docker Compose](#option-2-docker-compose)
  - [Cloudflare Workers](#cloudflare-workers)
    - [Git-based CI/CD](#git-based-cicd)
  - [Dokploy](#dokploy)
  - [Deploying to other platforms](#deploying-to-other-platforms)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Getting started

### Prerequisites

- Use the Node.js version pinned in [`.node-version`](../.node-version). Vite+ uses the same pin in Docker, and CI reads the same file.
- Install Vite+ with `curl -fsSL https://vite.plus | bash` on macOS or Linux. On Windows, run `irm https://vite.plus/ps1 | iex`.
- Install pnpm 12 or newer with `vp install -g pnpm`.
- Use Docker for guided PostgreSQL setup and Compose deployments. Local D1 setup uses Wrangler.

### Setup

Create your project with the [project generator](https://github.com/tsu-moe/tsu-stack/blob/main/tools/create-tsu-stack/README.md).

```bash
npm create tsu-stack@latest my-app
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

### Running PostgreSQL variants with Docker locally

To run the apps and PostgreSQL in Docker, copy the environment example and set the values for your deployment. Compose builds the database URL from `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`. Use `vp run docker:up:build` when you need to rebuild the images.

```bash
cp .env.docker.example .env.docker # And set environment variables as needed
vp run docker:up
vp run docker:up:build # OR: force a rebuild when you make changes to the code
```

### Database migrations

| Variant                            | Database   | Migration command          |
| ---------------------------------- | ---------- | -------------------------- |
| `separate`, `merged`, `cloudflare` | PostgreSQL | `vp run db:migrate`        |
| `cloudflare-d1`                    | Local D1   | `vp run db:migrate:local`  |
| `cloudflare-d1`                    | Remote D1  | `vp run db:migrate:remote` |

Verify the target before applying migrations. For PostgreSQL, check the effective `DATABASE_URL` that `packages/db/drizzle.config.ts` reads. For D1, check the `DB` binding in `apps/web/wrangler.jsonc`.

## Tech stack

| Technology                                    | Role in the project                                                                                                                                                                                   | Alternatives and related tools                                                     |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [pnpm](https://pnpm.io/)                      | Manages workspace packages and shares dependency versions through catalogs.                                                                                                                           | npm, Yarn                                                                          |
| [Vite+](https://viteplus.dev/)                | Runs development, builds, tests, formatting, linting, and Git hooks.                                                                                                                                  | Turborepo, Nx, Vitest, Prettier, ESLint, husky, lint-staged, lefthook, tsdown, tsc |
| [TanStack Start](https://tanstack.com/router) | React framework with support for single-page apps, server rendering, incremental static regeneration, and TanStack Query. Node.js variants use Nitro. Worker variants use the Cloudflare Vite plugin. | Next.js, Remix, React Router                                                       |
| [Paraglide.js](https://paraglide.dev/)        | Compiles translations for the web app.                                                                                                                                                                | i18next, next-intl                                                                 |
| [Hono](https://hono.dev/)                     | Routes API requests on Node.js and Cloudflare Workers using web-standard APIs.                                                                                                                        | Express.js, Fastify, Elysia.js                                                     |
| [oRPC](https://orpc.dev/)                     | Defines typed API procedures and generates OpenAPI specs. [Scalar](https://scalar.com/) displays the API reference.                                                                                   | tRPC                                                                               |
| [Drizzle ORM](https://orm.drizzle.team/)      | Defines the database schema and provides typed queries.                                                                                                                                               | Prisma, TypeORM                                                                    |
| [PostgreSQL](https://www.postgresql.org/)     | Stores relational data in the PostgreSQL variants.                                                                                                                                                    | MySQL, MariaDB                                                                     |
| [Better Auth](https://better-auth.com/)       | Handles self-hosted authentication and OAuth providers.                                                                                                                                               | Auth.js                                                                            |
| [Docker](https://www.docker.com/)             | Runs containers for local development and deployment.                                                                                                                                                 | Podman                                                                             |
| [shadcn/ui](https://ui.shadcn.com/)           | Provides accessible React components that you can customize.                                                                                                                                          | Chakra UI, Material UI, Mantine UI                                                 |

## Environment variables

The web app and API share the [Varlock schema](../.env.schema). Guided setup creates a gitignored `.env.local`. Exported variables override values in that file.

### Required variables

These requirements apply to the `separate` variant. The build and startup commands manage `IS_BUILD`. Leave it out of `.env.local` and deployment settings.

| Variable             | Local development              | Production runtime | Builds and tests   |
| -------------------- | ------------------------------ | ------------------ | ------------------ |
| `DATABASE_URL`       | **Required**                   | **Required**       | Loopback URL       |
| `BETTER_AUTH_SECRET` | **Required**                   | **Required**       | Placeholder secret |
| `VITE_SERVER_URL`    | `http://localhost:5000/server` | **Required**       | Local default      |
| `VITE_WEB_URL`       | `http://localhost:3000/web`    | **Required**       | Local default      |

Use the same public base URLs for the deployment build and runtime. Public URLs use HTTP or HTTPS and can include a mount path. Leave out credentials, query strings, and fragments.

### Manual local setup

If you skipped guided setup, create `.env.local` at the project root.

1. Set `DATABASE_URL` to your PostgreSQL connection URL. With the bundled database, use `postgresql://postgres:changeme@localhost:5432/<database-name>`. Match `<database-name>` to `POSTGRES_DB` in the [development Compose file](../packages/db/docker-compose.dev.yaml).
2. Run `vp run auth:secret`. Set `BETTER_AUTH_SECRET` to the generated value. The secret must be at least 32 characters.
3. Run `vp exec varlock load --agent` to validate your configuration.

### Optional overrides

| Variable                      | Default       | Purpose                                                                                            |
| ----------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                    | `development` | Runtime mode. Accepts `development`, `production`, or `test`.                                      |
| `BETTER_AUTH_TRUSTED_PROXIES` | Unset         | Comma-separated IP addresses or CIDR ranges for proxies that append `X-Forwarded-For`.             |
| `VITE_IMGPROXY_URL`           | Unset         | Public imgproxy base URL. imgproxy is disabled when unset.                                         |
| `VITE_IMGPROXY_SIGNATURE`     | `_`           | Public imgproxy signature path segment. Accepts `_`, `insecure`, or a precomputed signature.       |
| `ENABLE_OPEN_API_DOCS`        | `false`       | Publishes `/openapi.json` and `/docs` under the API base path. Match the build and runtime values. |
| `SOURCE_COMMIT`               | `unknown`     | Commit SHA of the deployed build.                                                                  |

## Deployment

Deploy the web app and API independently with the default `separate` variant. The merged variants run both in one Node.js app or Cloudflare Worker.

Prefer one public origin so the web app receives the auth cookie during server rendering. Set both public URLs with their base paths and preserve those paths in the proxy. For separate origins, configure Better Auth cookies, trusted origins, CORS, and `OPTIONS` forwarding. Test sign-in and OAuth in Safari. See [WebKit's tracking prevention guide](https://webkit.org/tracking-prevention/).

For apps under a subpath, serve `/robots.txt` at the domain root. To advertise one sitemap index for multiple apps, publish it at the root and reference it in `__root.tsx`. See [Google's robots.txt guide](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

If you add a nonce-based content security policy (CSP), verify hydration with the policy sent as a response header. See the TanStack issues on [duplicate hydration scripts](https://github.com/TanStack/router/issues/8550) and [nonce timing](https://github.com/TanStack/router/issues/8789).

### Coolify

For Dockerfile builds, set the public URLs at build time and runtime. The Compose file passes database and auth credentials at runtime.

> [!CAUTION]
> For Dockerfile builds, set the build-time scope for `DATABASE_URL` and `BETTER_AUTH_SECRET` to **Not available during build**. Keep both values available at runtime. See [Coolify environment variable scopes](https://coolify.io/docs/applications/configuration/environment-variables#build-and-runtime-scope).

If either app uses a base path, leave **Strip Prefixes** unchecked in **Advanced**. This applies to both deployment options.

#### Option 1: separate Dockerfiles

Separate Dockerfiles support rolling updates in Coolify with little downtime. Scaling the apps takes more work than with Docker Compose.

##### Server deployment

1. Set **Base Directory** to `/`.
2. Set **Dockerfile Location** to `/apps/server/Dockerfile`.
3. Set **Domain** to a URL such as `https://example.com/server`.
4. Expose port `5000`.

##### Web deployment

1. Set **Base Directory** to `/`.
2. Set **Dockerfile Location** to `/apps/web/Dockerfile`.
3. Set **Domain** to a URL such as `https://example.com/web`.
4. Expose port `3000`.

For each app, set the required values on the **Environment Variables** tab, then select **Deploy**. See [Environment variables](#environment-variables).

#### Option 2: Docker Compose

1. Create an app in Coolify. Select **Private Repository (with GitHub App)** and choose your repository.
2. Set **Build Pack** to **Docker Compose** and **Docker Compose Location** to `/docker-compose.coolify.yaml`.
3. Include the port in each domain URL. For example, use `https://example.com:3000/web` for the web app and `https://example.com:5000/server` for the API. See [Server deployment](#server-deployment) and [Web deployment](#web-deployment).
4. Set the required values on the **Environment Variables** tab. See [Environment variables](#environment-variables).
5. Select **Deploy**.

### Cloudflare Workers

Choose `cloudflare` or `cloudflare-d1` when you create the project. For example, run `npm create tsu-stack@latest my-app -- --variant cloudflare`. Both variants use the Cloudflare Vite plugin and run the Hono API in the Worker.

- The `cloudflare` variant uses PostgreSQL. Set the runtime `DATABASE_URL` and apply PostgreSQL migrations before deployment. The Worker calls `createDb()` in the request path. See the [PostgreSQL Worker branch](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare).
- The `cloudflare-d1` variant uses a D1 database with a `DB` binding. Create the database with `--setup cloudflare` when you generate the project, or configure the binding in `apps/web/wrangler.jsonc` before deployment. See the [D1 Worker branch](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare-d1).

Use the same public origin for the web app and API. If the web app is at `https://example.com/web`, set `VITE_WEB_URL` to that URL and `VITE_SERVER_URL` to `https://example.com/web/server`. Pass the same URLs to build and deploy. Provide `BETTER_AUTH_SECRET` to the deploy job through its secret store.

Varlock uploads schema-managed values as Worker variables and secrets. Before your first Varlock deploy, add any existing dashboard variables and secrets your app uses to the schema and supply their values to the deploy job. Varlock replaces the previous set. See [Varlock's Cloudflare guide](https://varlock.dev/integrations/cloudflare/).

> [!WARNING]
> For `cloudflare-d1`, `vp run deploy` applies remote D1 migrations before publishing the Worker. Verify the Cloudflare account, Worker, and `DB` binding before deploying manually or enabling automated deployments.

For a manual deployment, run `vp exec wrangler login` from `apps/web`. Build and deploy from the project root.

```bash
vp run build
vp run deploy
```

#### Git-based CI/CD

Connect your repository to Workers Builds and select the branch with the Worker variant. Set the build command to `pnpm exec vp run build` and the deploy command to `pnpm exec vp run deploy`. Provide the deployment values in the Workers Builds environment. See the [Workers Builds configuration guide](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

### Dokploy

Use the included Dockerfiles to deploy the web app and API on [Dokploy](https://dokploy.com).

1. Connect your repository to two applications, one for the API and one for the web app.
2. Select **Dockerfile** as the build type for both applications and use the settings below.

   | Setting             | Server                   | Web                   |
   | ------------------- | ------------------------ | --------------------- |
   | Dockerfile Path     | `apps/server/Dockerfile` | `apps/web/Dockerfile` |
   | Docker Context Path | `.` (repository root)    | `.` (repository root) |
   | Docker Build Stage  | `production`             | `production`          |

3. Set `VITE_SERVER_URL` and `VITE_WEB_URL` as **Build Time Arguments** and runtime variables. If you use imgproxy, set its public variables on the web app.
4. Set `DATABASE_URL` and `BETTER_AUTH_SECRET` under the runtime **Environment Variables** for both applications.
5. Assign domains that match the URLs. Route to container port `5000` for the API and `3000` for the web app. Save the settings and deploy both applications.

Varlock supplies disposable credentials during Docker builds and validates production credentials at startup. Rebuild when the public URLs change. For build steps that need credentials, use a [BuildKit secret mount](https://docs.docker.com/build/building/secrets/).

### Deploying to other platforms

The TanStack Start web app uses [Nitro](https://nitro.build). To deploy to a platform such as Cloudflare Workers, Vercel, AWS Lambda, or Deno Deploy, set its Nitro preset in `apps/web/vite.config.ts`. See the [Nitro deployment targets](https://nitro.build/deploy).

Run the standalone API in `apps/server` on Node.js, such as in a container, on a virtual server, or on a Node.js serverless platform. For Cloudflare Workers, use a Worker variant.

## Contributing

For web changes, check where the code belongs and when to move it into a shared layer. See the [project organization guide](../.agents/organization.md).

Check whether to open an issue before you start work. See the [contributing guide](CONTRIBUTING.md).

Fork the repository, commit your changes, and push them to your fork. Then open a pull request. For help with your first pull request, see this [GitHub pull request tutorial](https://www.freecodecamp.org/news/how-to-make-your-first-pull-request-on-github-3).

Report bugs in GitHub issues. You can also star or share the repository.

## Acknowledgements

This repository builds on [mugnavo/cove-monorepo](https://github.com/mugnavo/cove-monorepo).

## License

The project uses the [MIT License](../LICENSE).
