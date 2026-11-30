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

## Table of Contents

- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Setup](#setup)
  - [Keeping Template Changes](#keeping-template-changes)
  - [Running PostgreSQL Variants with Docker Locally](#running-postgresql-variants-with-docker-locally)
  - [Database Migrations](#database-migrations)
- [Tech Stack](#tech-stack)
- [Deployment](#deployment)
  - [Coolify](#coolify)
    - [Option 1: Separate Dockerfiles](#option-1-separate-dockerfiles)
      - [Server Deployment](#server-deployment)
      - [Web Deployment](#web-deployment)
    - [Option 2: Docker Compose](#option-2-docker-compose)
  - [Cloudflare Workers](#cloudflare-workers)
    - [Git-based CI/CD](#git-based-cicd)
  - [Dokploy](#dokploy)
  - [Deploying to Other Platforms](#deploying-to-other-platforms)
- [Environment Variables](#environment-variables)
  - [Server](#server)
  - [Web](#web)
- [Merging Server to Web App](#merging-server-to-web-app)
- [Issue Watchlist](#issue-watchlist)
  - [Pitfalls](#pitfalls)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Getting Started

### Prerequisites

- **Node.js** — use the version pinned in [`.node-version`](../.node-version). Vite+ resolves the same version in the Docker build, and CI reads the same file.
- **Vite Plus (vp)**
  - install via `curl -fsSL https://vite.plus | bash` (macOS/Linux) or `irm https://vite.plus/ps1 | iex` (Windows)
- **pnpm** ≥ 12
  - install via `vp install -g pnpm`
- **Docker** for guided PostgreSQL setup and Compose deployments. Local D1 setup runs through Wrangler.

### Setup

Create your project with the [scaffolding CLI](https://github.com/tsu-moe/tsu-stack/tree/main/tools/create-tsu-stack).

```bash
npm create tsu-stack@latest my-app
```

If you complete guided local setup, start the app from your project directory.

```bash
cd my-app
vp run dev
```

If you skip guided local setup, follow the commands the CLI prints to prepare your environment and database before you start the app.

### Keeping Template Changes

Projects created from this template include the `sync-template` agent skill. Ask your coding agent to use `$sync-template` when you want to compare or integrate updates from the matching tsu-stack branch. The generated `.tsu-stack.jsonc` file records the exact source commit used at creation time.

### Running PostgreSQL Variants with Docker Locally

As an alternative to `vp run dev`, you can run the full stack inside Docker using the local compose file:

```bash
cp .env.docker.example .env.docker # And set environment variables as needed
vp run docker:up
vp run docker:up:build # OR: force a rebuild when you make changes to the code
```

### Database Migrations

| Variant                            | Database   | Migration command          |
| ---------------------------------- | ---------- | -------------------------- |
| `separate`, `merged`, `cloudflare` | PostgreSQL | `vp run db:migrate`        |
| `cloudflare-d1`                    | Local D1   | `vp run db:migrate:local`  |
| `cloudflare-d1`                    | Remote D1  | `vp run db:migrate:remote` |

For PostgreSQL, the migration targets the effective `DATABASE_URL` read by `packages/db/drizzle.config.ts`. For D1, the migration targets the `DB` binding in `apps/web/wrangler.jsonc`. Verify the database target before applying migrations.

## Tech Stack

Here is a non-exhaustive list of the main technologies used in this project, along with their purposes and possible alternatives they replace:

| Technology                                        | Purpose                                                                                                                                                                                    | Replaces/Similar Alternatives                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| [**pnpm**](https://pnpm.io/)                      | Fast, disk-efficient package manager for Node.js with package catalogs for monorepo dependecy deduplication.                                                                               | npm, yarn                                                                          |
| [**Vite Plus (Vite+)**](https://viteplus.dev/)    | Unified toolchain for development, testing, and building the monorepo.                                                                                                                     | Turborepo, Nx, Vitest, Prettier, ESLint, husky, lint-staged, lefthook, tsdown, tsc |
| [**TanStack Start**](https://tanstack.com/router) | Modern full-stack React framework with support for SPA, SSR, ISR, and integrated with TanStack Query. The Node variants use Nitro, and the Worker variants use the Cloudflare Vite plugin. | Next.js, Remix, React Router                                                       |
| [**Paraglide.js**](https://paraglide.dev/)        | Compiled internationalization (i18n) library for managing translations.                                                                                                                    | i18next, next-intl                                                                 |
| [**Hono**](https://hono.dev/)                     | Lightweight web server framework built on web standards and is WinterCG-compliant for cross-platform portability.                                                                          | Express.js, Fastify, Elysia.js                                                     |
| [**oRPC**](https://orpc.dev/)                     | RPC framework to define API routes and generate OpenAPI specs and documentation with [Scalar](https://scalar.com/).                                                                        | tRPC                                                                               |
| [**Drizzle ORM**](https://orm.drizzle.team/)      | Type-safe and lightweight ORM for database interactions.                                                                                                                                   | Prisma, TypeORM                                                                    |
| [**PostgreSQL**](https://www.postgresql.org/)     | Stable open-source relational database.                                                                                                                                                    | MySQL, MariaDB                                                                     |
| [**Better Auth**](https://better-auth.com/)       | Self-hosted authentication framework with support for all major OAuth providers.                                                                                                           | Auth.js                                                                            |
| [**Docker**](https://www.docker.com/)             | Containerization for local development and deployment.                                                                                                                                     | Podman                                                                             |
| [**shadcn/ui**](https://ui.shadcn.com/)           | Accessible and customizable React component library.                                                                                                                                       | Chakra UI, Material UI, Mantine UI                                                 |

## Deployment

The default `separate` variant deploys the web and API apps independently. The merged variants serve both from a single Node app or Worker.

### Coolify

For Dockerfile builds, configure the public URLs at build time and runtime. Set the Build time scope of `DATABASE_URL` and `BETTER_AUTH_SECRET` to **Not available during build** and leave them available at runtime. The Compose definition already passes the database and auth credentials at runtime. See [Coolify environment variable scopes](https://coolify.io/docs/applications/configuration/environment-variables#build-and-runtime-scope).

Coolify can be used to deploy the server and web applications. Choose a strategy and follow the steps below to configure each app:

#### Option 1: Separate Dockerfiles

> [!WARNING]
> This approach retains rolling updates in Coolify and has minimal downtime, but it is harder to scale compared to Docker Compose.

##### Server Deployment

1. **Base Directory**: `/`.
2. **Dockerfile Location**: `/apps/server/Dockerfile`.
3. **Domain**: Assign a domain, e.g., `https://example.com/server`.
4. **Port**: Expose port `5000`.

##### Web Deployment

1. **Base Directory**: `/`.
2. **Dockerfile Location**: `/apps/web/Dockerfile`.
3. **Domain**: Assign a domain, e.g., `https://example.com/web`.
4. **Port**: Expose port `3000`.

> [!CAUTION]
> Ensure that the `Strip Prefixes` option is unchecked in the `Advanced` settings to avoid issues with custom base paths.

Finally, set any required [environment variables](#environment-variables) in the "Environment Variables" tab for each application and press the "Deploy" button to start the deployment process.

#### Option 2: Docker Compose

1. When creating a new application in Coolify, select "Private Repository (with GitHub App)" and select your repository with your tsu-stack app.
2. Next, change the "Build Pack" to "Docker Compose" and set the "Docker Compose Location" to `/docker-compose.coolify.yaml`.
3. Refer to [Server Deployment](#server-deployment) and [Web Deployment](#web-deployment) sections above for domain configurations.

- you need to explicitly bind the port in the domain since Docker Compose doesn't have `Expose Port`, for example: `https://example.com:3000/web` for the web app and `https://example.com:5000/server` for the server.

4. Set any required [environment variables](#environment-variables) in the "Environment Variables" tab.
5. Press the "Deploy" button to start the deployment process.

> [!CAUTION]
> Ensure that the `Strip Prefixes` option is unchecked in the `Advanced` settings to avoid issues with custom base paths.

### Cloudflare Workers

Choose `cloudflare` or `cloudflare-d1` in the scaffolding CLI. For example, run `vpx create-tsu-stack@latest my-app --variant cloudflare`. Both configure the Cloudflare Vite plugin and mount Hono in the Worker.

- [`cloudflare`](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare) uses PostgreSQL. Set the runtime `DATABASE_URL` and apply PostgreSQL migrations before deploying. The Worker creates its database client through `createDb()` in the request path.
- [`cloudflare-d1`](https://github.com/tsu-moe/tsu-stack/tree/variant/merged-cloudflare-d1) uses the `DB` binding. You can provision it during scaffolding with `--setup cloudflare` or configure the binding in `apps/web/wrangler.jsonc` before deploying. The deploy task applies remote D1 migrations before publishing the Worker.

Use the same public origin for both URLs. For a web app mounted at `https://example.com/web`, set `VITE_WEB_URL` to that URL and `VITE_SERVER_URL` to `https://example.com/web/server`. Configure the public URLs for the build and runtime. Set credentials such as `BETTER_AUTH_SECRET` as Worker runtime secrets.

For a manual deployment, run `vp exec wrangler login` from `apps/web`. Then build and deploy from the project root:

```bash
vp run build
vp run deploy
```

#### Git-based CI/CD

Connect the project to [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and select the branch containing the Worker variant. Set the build and deploy commands and configure the build variables and Worker runtime secrets in Cloudflare. Verify the account, Worker, and database before enabling deploys that apply migrations.

### Dokploy

[Dokploy](https://dokploy.com) can deploy the server and web applications using the included Dockerfiles.

1. Create two applications connected to your repository, one for the server and one for the web app.
2. Select the **Dockerfile** build type for each application and configure:

   | Setting             | Server                   | Web                   |
   | ------------------- | ------------------------ | --------------------- |
   | Dockerfile Path     | `apps/server/Dockerfile` | `apps/web/Dockerfile` |
   | Docker Context Path | `.` (repository root)    | `.` (repository root) |
   | Docker Build Stage  | `production`             | `production`          |

3. Set `VITE_SERVER_URL` and `VITE_WEB_URL` as **Build Time Arguments** and runtime variables. On the web application, also set the public imgproxy values if you use imgproxy.
4. Put `DATABASE_URL` and `BETTER_AUTH_SECRET` in the runtime **Environment Variables** for both applications.
5. Assign domains matching `VITE_SERVER_URL` and `VITE_WEB_URL`, routing to container ports `5000` for the server and `3000` for the web app. Save the settings and deploy both applications.

The Docker build uses the checked-in `packages/env/.env.example` for validation and prerendering. Rebuild when the public URLs change. If you add a build step that requires sensitive input, use a [BuildKit secret mount](https://docs.docker.com/build/building/secrets/) for that step.

### Deploying to Other Platforms

TanStack Start uses [Nitro](https://nitro.build) as its server engine, which means the **web app** can be deployed to any platform Nitro supports out of the box - Cloudflare Workers, Vercel, AWS Lambda, Deno Deploy, and [many more](https://nitro.build/deploy). Configure the target by setting the appropriate Nitro preset in `apps/web/vite.config.ts`.

> [!CAUTION]
> The **server** (`apps/server`) is a Node.js/Hono server and is not compatible with edge runtimes like Cloudflare Workers. It must be deployed to a Node.js-capable environment (e.g. a VPS, container, or serverless platform with Node.js support). This is by design - the dedicated Node.js server is cheaper to self-host for database-heavy workloads.

## Environment Variables

### Server

For the Hono server, use the following environment variables:

| Variable Name                 | Required | Default Value | Description                                                                                                   |
| ----------------------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------------- |
| `VITE_SERVER_URL`             | ✅       | -             | Base URL for the server. May also include a subpath if needed, ex: `https://example.com/server`.              |
| `VITE_WEB_URL`                | ✅       | -             | Base URL for the web app. May also include a subpath if needed, ex: `https://example.com/web`.                |
| `BETTER_AUTH_SECRET`          | ✅       | -             | Secret key for Better-Auth. Generate with `vp run auth:secret`.                                               |
| `BETTER_AUTH_TRUSTED_PROXIES` | ❌       | -             | Comma-separated IP addresses or CIDR ranges for proxies allowed to append the client `X-Forwarded-For` chain. |
| `DATABASE_URL`                | ✅       | -             | PostgreSQL connection string (not required using `cloudflare-d1` variant).                                    |
| `ENABLE_OPEN_API_DOCS`        | ❌       | `false`       | Enable OpenAPI `/docs` endpoint.                                                                              |

### Web

For the web app, use the following environment variables:

| Variable Name             | Required | Default Value | Description                                                                                                                         |
| ------------------------- | -------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SERVER_URL`         | ✅       | -             | Base URL for the server. May also include a subpath if needed, ex: `https://example.com/server`.                                    |
| `VITE_WEB_URL`            | ✅       | -             | Base URL for the web app. May also include a subpath if needed, ex: `https://example.com/web`.                                      |
| `BETTER_AUTH_SECRET`      | ✅       | -             | Secret key for Better-Auth. Generate with `vp run auth:secret`.                                                                     |
| `DATABASE_URL`            | ✅       | -             | PostgreSQL connection string (not required using `cloudflare-d1` variant).                                                          |
| `VITE_IMGPROXY_URL`       | ❌       | -             | URL for image optimization. You'll need to deploy your own [imgproxy](https://hub.docker.com/r/darthsim/imgproxy/) container first. |
| `VITE_IMGPROXY_SIGNATURE` | ❌       | `_`           | imgproxy signature path segment. Use `insecure` or a precomputed signature if your imgproxy setup requires it.                      |

## Merging Server to Web App

For a single Node deployment, select the [`merged` variant](https://github.com/tsu-moe/tsu-stack/tree/variant/merged). Its [Start server route](https://github.com/tsu-moe/tsu-stack/blob/variant/merged/apps/web/src/routes/server/%24.ts) forwards `GET`, `OPTIONS`, and `POST` to the Hono app. The route normalizes Nitro's request wrapper so Hono can handle streamed request bodies. The merged app packages PostgreSQL migrations and omits the standalone Hono listener.

Keep both public URLs on the same origin and include the web mount in the API URL. Supply production database and auth credentials at runtime. The Docker build uses the example environment for validation and prerendering.

Use the `separate` variant if you need to deploy or scale the web and API apps independently.

## Issue Watchlist

Last verified on November 10, 2026.

- [TanStack Router #7529](https://github.com/TanStack/router/issues/7529) - Keep the Router/Start dependency set pinned because newer `router-core` releases can leave the SSR query stream open until the serialization timeout.
- [TanStack Router #6275](https://github.com/TanStack/router/issues/6275) - Keep the Vite preview host on `127.0.0.1` so Docker prerender builds can reach the preview server.
- [TanStack Router #8550](https://github.com/TanStack/router/issues/8550) - A CSP nonce delivered in a response header can make hydration duplicate inline module scripts because the browser hides the nonce from `getAttribute()`.
- [TanStack Router #8789](https://github.com/TanStack/router/issues/8789) - Hydration scripts can miss a CSP nonce when it is assigned after the router's SSR state is created.

### Pitfalls

- Prefer exposing the web app and API on one public origin, such as `https://example.com` and `https://example.com/server`. Host-only auth cookies then reach authenticated SSR without being shared with sibling subdomains. Different-site auth can also fail in Safari because WebKit's [Intelligent Tracking Prevention (ITP)](https://webkit.org/tracking-prevention/) applies Full Third-Party Cookie Blocking. If separate public origins are unavoidable, test authenticated SSR and OAuth in Safari and configure Better Auth cookies, trusted origins, CORS, and proxy routing deliberately; sibling subdomains are same-site for ITP but still do not share host-only cookies.
- The template does not enforce CSP because the TanStack nonce issues in the watchlist can break hydration. Treat all user-authored HTML as untrusted and sanitize it before rendering. Revisit a strict nonce- or hash-based CSP before adding high-risk script integrations; do not silence CSP errors with `unsafe-inline` as a permanent fix.
- If you change the API's `/server` path or put web and API on different origins, update `VITE_SERVER_URL`, proxy routing, CORS origins, and `OPTIONS` forwarding to match.
- For per-client rate limits behind a proxy, set `BETTER_AUTH_TRUSTED_PROXIES` to only the proxy IP addresses or CIDR ranges that append `X-Forwarded-For`. Leave it empty for direct connections. If the list is too broad, clients in that range can spoof forwarded addresses and bypass limits; if the actual proxy is omitted, all traffic is grouped under the proxy address.
- If you deploy to production, replace the example `BETTER_AUTH_SECRET` with a generated secret shared by the web app and API. If you publish Cloudflare build artifacts outside Wrangler, exclude `dist/<worker>/.dev.vars`, which can contain build secrets.
- If the web app runs under a subpath such as `/web` and you want search engines to discover `robots.txt`, expose it at the [domain root](https://developers.google.com/search/docs/crawling-indexing/robots/intro) through a redirect or root route. For multiple subpath apps, add a root sitemap index and point `__root.tsx` at it if you want the app to advertise that index.

## Contributing

See the [project organization guide](../.agents/organization.md) for where to put new web code and when to extract shared pieces.

Pull requests and bug reports are welcome. See the [contributing guide](CONTRIBUTING.md) for when to discuss a change first.

To get started, fork the repo, make your changes, add, commit, and push your changes to your fork. Then, open a pull request. If you're new to GitHub, [this tutorial](https://www.freecodecamp.org/news/how-to-make-your-first-pull-request-on-github-3) might help.

You can support the project by giving it a star, sharing it with your friends, contributing to the project, and reporting any bugs you find.

## Acknowledgements

This repository builds on [mugnavo/cove-monorepo](https://github.com/mugnavo/cove-monorepo).

## License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.
