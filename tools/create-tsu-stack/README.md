# create-tsu-stack

Create a TypeScript project with TanStack Start and a Hono API. Choose a template for Node.js or Cloudflare Workers.

## Quick start

The CLI requires Node.js 22.18 or newer. Before installing project dependencies or running the app, check the template's [Node.js, Vite+, and pnpm requirements](https://github.com/tsu-moe/tsu-stack/blob/main/.github/README.md#prerequisites).

```bash
npm create tsu-stack@latest my-app
```

Choose a variant and whether to install dependencies, initialize Git, and set up the database. If you choose local setup, start the app after the CLI finishes.

```bash
cd my-app
vp run dev
```

If you skip installation or database setup, follow the commands the CLI prints after generation. The generated project's `.github/README.md` covers setup and deployment for the selected variant.

## Choose a variant

| Variant         | Deployment                               | Database      |
| --------------- | ---------------------------------------- | ------------- |
| `separate`      | Separate web app and Node.js API         | PostgreSQL    |
| `merged`        | Web app and API in one Node.js app       | PostgreSQL    |
| `cloudflare`    | Web app and API in one Cloudflare Worker | PostgreSQL    |
| `cloudflare-d1` | Web app and API in one Cloudflare Worker | Cloudflare D1 |

`--setup local` uses Docker for PostgreSQL or Wrangler for local D1. With `cloudflare-d1`, `--setup cloudflare` requires an interactive terminal. It creates or reuses a remote D1 database, writes the binding to `apps/web/wrangler.jsonc`, and applies remote migrations.

## Run in a script

Pass a destination and `--yes` to skip project prompts. With `npm create`, put generator flags after `--`. The first `--yes` answers npm's package installation prompt.

```bash
npm create --yes tsu-stack@latest my-app -- --variant cloudflare-d1 --yes --dry-run
```

`--dry-run` resolves the template commit and prints the replay command without creating the project or running setup. Remove `--dry-run` to generate the project. The generated `.tsu-stack.jsonc` records the inputs, source branch, commit, and replay command. Use `--ref <sha>` to reuse the same template revision.

With the generator's `--yes`, the defaults are `separate`, dependency installation, Git initialization, and `--setup none`. Use `--display-name` and `--scope` to override the names derived from the destination. If you pass `--no-install`, run `vp install` in the generated project and commit `pnpm-lock.yaml` before the first CI run.

```bash
npx create-tsu-stack@latest --help
```

## Recover from a failed run

Choose a new or empty destination. Use `.` for an empty current directory. If the destination contains files, interactive mode asks you to choose another path and `--yes` exits with an error.

If a step fails after generation, follow the recovery commands the CLI prints for the generated project. If copying into the current directory fails, the CLI prints the staging path and keeps the files it already copied.

## Support

Report CLI bugs in [tsu-stack issues](https://github.com/tsu-moe/tsu-stack/issues). For CLI development and release instructions, see the [maintainer guide](https://github.com/tsu-moe/tsu-stack/blob/main/tools/create-tsu-stack/MAINTAINING.md).
