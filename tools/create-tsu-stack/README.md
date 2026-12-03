# create-tsu-stack

Create a [tsu-stack](https://github.com/tsu-moe/tsu-stack) project with interactive prompts or command-line flags.

The CLI requires Node.js 22.18 or newer. Before running the generated app, check the [project's Node.js and Vite+ prerequisites](https://github.com/tsu-moe/tsu-stack#getting-started).

```bash
npm create tsu-stack@latest my-app
# or
vpx create-tsu-stack@latest my-app
```

The CLI asks where to create the project, what to name it, which package scope to use, and which variant to generate. It also asks whether to install dependencies, initialize Git, and set up a database. Use flags to provide the same answers in scripts.

```bash
vpx create-tsu-stack@latest my-app \
  --display-name "My App" \
  --scope @my-app \
  --variant cloudflare \
  --install \
  --git \
  --setup none \
  --yes
```

`--yes` selects `separate`, installs dependencies, initializes Git, and skips database and cloud setup by default. Use `--dry-run` to see the resolved source commit and replay command without writing files or running setup commands.

## Destinations and recovery

Use a new path, an empty directory, or `.` if the current directory is empty. In an interactive session, the CLI asks for a different path if the directory is occupied. In scripts, pass an explicit path and `--yes`. An occupied directory causes the command to fail. Run Cloudflare setup in a terminal so you can select the account.

The CLI prepares files in a staging directory before it puts them in place. If copying into the current directory fails, the CLI prints the staging path and leaves the files it already copied. If installation, local setup, or Git initialization fails after the files are in place, the CLI prints the failed step, project path, and instructions for continuing. Setup preserves the local environment file and its auth secret on retry. Current templates use `.env.local`. Older refs use `packages/env/.env`.

## Variants

- `separate` uses `main` to run the TanStack Start web app and Hono API as separate applications. The API runs on Node.js.
- `merged` uses `variant/merged` to run the web app and API in one Node.js app.
- `cloudflare` uses `variant/merged-cloudflare` to run the web app and API in one Cloudflare Worker with PostgreSQL.
- `cloudflare-d1` uses `variant/merged-cloudflare-d1` to run the web app and API in one Cloudflare Worker with D1.

For `cloudflare-d1`, `--setup local` creates the environment file and runs local D1 migrations through Wrangler without Docker. For remote setup, `--setup cloudflare` signs in through Wrangler and creates a remote D1 database named after your project. It writes the binding to `apps/web/wrangler.jsonc` and applies remote migrations. The other variants use Docker and PostgreSQL for guided local setup.

Check `.tsu-stack.jsonc` for the inputs, source branch, exact commit SHA, and replay command. The generator removes its own package, its maintainer documentation, and the template lockfile from the generated project.

If you use `--no-install`, run `vp install` in the project and commit `pnpm-lock.yaml` before the first CI run. CI uses `--frozen-lockfile`.

Run `vpx create-tsu-stack@latest --help` to list the flags. For CLI development and releases, see the [CLI maintainer guide](MAINTAINING.md).
