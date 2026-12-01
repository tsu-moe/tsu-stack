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
- [Environment variables](#environment-variables)
  - [Server](#server)
  - [Web](#web)
- [Merging server to web app](#merging-server-to-web-app)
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

Create your project with the [project generator](https://github.com/tsu-moe/tsu-stack/tree/main/tools/create-tsu-stack).

```bash
npm create tsu-stack@latest my-app
```

After guided local setup, start the app from your project directory.

```bash
cd my-app
vp run dev
```

If you skip guided local setup, use the commands the CLI prints to prepare your environment and database.

### Keeping template changes

Generated projects include the `sync-template` skill. Use `$sync-template` with your coding agent to compare or apply updates from the matching tsu-stack branch. Check `.tsu-stack.jsonc` for the commit used to create the project.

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

Choose `cloudflare` or `cloudflare-d1` when you create the project. For example, run `vpx create-tsu-stack@latest my-app --variant cloudflare`. Both variants use the Cloudflare Vite plugin and run the Hono API in the Worker.

- The `cloudflare` variant uses PostgreSQL. Set the runtime `DATABASE_URL` and apply PostgreSQL migrations before deployment. The Worker calls `createDb()` in the request path. See the [PostgreSQL Worker branch](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare).
- The `cloudflare-d1` variant uses a D1 database with a `DB` binding. Create the database with `--setup cloudflare` when you generate the project, or configure the binding in `apps/web/wrangler.jsonc` before deployment. See the [D1 Worker branch](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare-d1).

Use the same public origin for the web app and API. If the web app is at `https://example.com/web`, set `VITE_WEB_URL` to that URL and `VITE_SERVER_URL` to `https://example.com/web/server`. Set both URLs at build time and runtime. Store credentials such as `BETTER_AUTH_SECRET` as Worker runtime secrets.

Exclude `dist/<worker>/.dev.vars` if you publish build artifacts outside Wrangler. See [Cloudflare's Vite plugin secrets guide](https://developers.cloudflare.com/workers/vite-plugin/reference/secrets/).

> [!WARNING]
> For `cloudflare-d1`, `vp run deploy` applies remote D1 migrations before publishing the Worker. Verify the Cloudflare account, Worker, and `DB` binding before deploying manually or enabling automated deployments.

For a manual deployment, run `vp exec wrangler login` from `apps/web`. Build and deploy from the project root.

```bash
vp run build
vp run deploy
```

#### Git-based CI/CD

Connect your repository to Workers Builds and select the branch with the Worker variant. Set the build and deploy commands, build variables, and Worker runtime secrets in Cloudflare. See the [Workers Builds configuration guide](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

### Browser source maps

The web build archives hidden browser source maps under `apps/web/.cache/browser-source-maps/<git-sha>/<build-directory>/`. Retain the archive from the build that produced the deployed assets. Store it with restricted access. Match the Git SHA and hashed JavaScript filename to find the map. If the archive is labeled `unversioned`, record the Git SHA of the deployed build.

- If you deploy with the supplied Coolify Compose file, the web image uses the `coolify-with-source-maps` target. Use `docker cp` on the deployment host to save `/usr/local/share/tsu-stack/browser-source-maps.tar.gz` from the web container before removing it.
- For other Dockerfile deployments with restricted image access, opt into `coolify-with-source-maps` if your platform supports selecting a target. If you deploy the `production` target, export `/tmp/browser-source-maps.tar.gz` from the builder during the same build and retain it separately.
- For Workers, retain the archive in the build job that produces the Wrangler deployment output. Keep it outside the Worker asset directory.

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

The Docker build reads `packages/env/.env.example` for validation and prerendering. Rebuild when the public URLs change. For build steps that need credentials, use a [BuildKit secret mount](https://docs.docker.com/build/building/secrets/).

### Deploying to other platforms

The TanStack Start web app uses [Nitro](https://nitro.build). To deploy to a platform such as Cloudflare Workers, Vercel, AWS Lambda, or Deno Deploy, set its Nitro preset in `apps/web/vite.config.ts`. See the [Nitro deployment targets](https://nitro.build/deploy).

Run the standalone API in `apps/server` on Node.js, such as in a container, on a virtual server, or on a Node.js serverless platform. For Cloudflare Workers, use a Worker variant.

## Environment variables

### Server

| Variable                      | Required           | Default | Description                                                                                                                  |
| ----------------------------- | ------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SERVER_URL`             | Yes                | -       | API base URL, including any subpath, such as `https://example.com/server`.                                                   |
| `VITE_WEB_URL`                | Yes                | -       | Web app base URL, including any subpath, such as `https://example.com/web`.                                                  |
| `BETTER_AUTH_SECRET`          | Yes                | -       | Shared production secret for the web app and API. Generate it with `vp run auth:secret`.                                     |
| `BETTER_AUTH_TRUSTED_PROXIES` | No                 | -       | Exact IPs or narrow CIDRs of proxies that append `X-Forwarded-For`, separated by commas. Leave empty for direct connections. |
| `DATABASE_URL`                | Yes for PostgreSQL | -       | PostgreSQL connection string.                                                                                                |
| `ENABLE_OPEN_API_DOCS`        | No                 | `false` | Enables the OpenAPI `/docs` endpoint.                                                                                        |

### Web

| Variable                  | Required           | Default | Description                                                                                            |
| ------------------------- | ------------------ | ------- | ------------------------------------------------------------------------------------------------------ |
| `VITE_SERVER_URL`         | Yes                | -       | API base URL, including any subpath, such as `https://example.com/server`.                             |
| `VITE_WEB_URL`            | Yes                | -       | Web app base URL, including any subpath, such as `https://example.com/web`.                            |
| `BETTER_AUTH_SECRET`      | Yes                | -       | Use the same Better Auth secret as the API.                                                            |
| `DATABASE_URL`            | Yes for PostgreSQL | -       | PostgreSQL connection string.                                                                          |
| `VITE_IMGPROXY_URL`       | No                 | -       | URL of your [imgproxy](https://hub.docker.com/r/darthsim/imgproxy/) container for image optimization.  |
| `VITE_IMGPROXY_SIGNATURE` | No                 | `_`     | imgproxy signature path segment. If your setup requires it, use `insecure` or a precomputed signature. |

## Merging server to web app

Use the [`merged` variant](https://github.com/tsu-moe/tsu-stack/tree/variant/merged) to run the web app and API in one Node.js process. The Start server route forwards `GET`, `OPTIONS`, and `POST` to Hono. It normalizes Nitro's request wrapper so Hono can read streamed request bodies. The app includes PostgreSQL migrations. See the [Start server route](https://github.com/tsu-moe/tsu-stack/blob/variant/merged/apps/web/src/routes/server/%24.ts).

Keep both public URLs on the same origin and include the web app's base path in the API URL. Set production database and auth credentials at runtime. The Docker build reads the example environment for validation and prerendering.

Use the `separate` variant if you need to deploy or scale the web and API apps independently.

## Contributing

For web changes, check where the code belongs and when to move it into a shared layer. See the [project organization guide](../.agents/organization.md).

Check whether to open an issue before you start work. See the [contributing guide](CONTRIBUTING.md).

Fork the repository, commit your changes, and push them to your fork. Then open a pull request. For help with your first pull request, see this [GitHub pull request tutorial](https://www.freecodecamp.org/news/how-to-make-your-first-pull-request-on-github-3).

Report bugs in GitHub issues. You can also star or share the repository.

## Acknowledgements

This repository builds on [mugnavo/cove-monorepo](https://github.com/mugnavo/cove-monorepo).

## License

The project uses the [MIT License](../LICENSE).
