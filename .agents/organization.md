# Project organization

The web app adapts Feature-Sliced Design to TanStack Start. Start a screen or user-facing capability in the page that needs it. Keep its UI, data access, state, and assets together until another consumer needs the same responsibility. Move the reusable part directly to the closest lower layer that serves both. Keep screen-specific composition and behavior in the page.

## Choose a layer

| Web layer   | Use it for                                                                  | Example                                                           |
| ----------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `routes/`   | Metadata, guards, search validation, loader wiring, and rendering the owner | Render a dashboard page from its route.                           |
| `pages/`    | A screen and everything it alone owns                                       | Keep a dashboard-only sidebar and search in its page.             |
| `widgets/`  | Reusable composed sections or layouts                                       | Share a header and footer across public pages.                    |
| `features/` | Reusable user actions or capabilities                                       | The account menu handles sign-out on both the site and dashboard. |
| `entities/` | A domain concept shared across independent capabilities                     | A user summary used by account and team features.                 |
| `shared/`   | App-wide building blocks and infrastructure                                 | Share a centering layout across error screens.                    |

Use `shared/` for pieces independent of a product workflow. Move a primitive to the workspace UI package when it can serve multiple apps without router, env, locale, or analytics dependencies.

Imports flow from `routes → pages → widgets → features → entities → shared`. Peer slices stay independent. Compose peers from a higher layer or extract just their common dependency. Import another slice through its `index.ts`. Use `./` for neighboring files and `@/` for other segments in the same slice or direct access to shared modules.

When refactoring across layers, run `vpr fallow` and review cross-slice duplicate code for shared responsibilities. Confirm the copies serve the same behavior and move that part to the closest lower layer that can serve the actual owners. Keep page-specific inputs, guards, and composition with their owners. Run Fallow again to review the affected clone groups.

## Organize a slice

Create segments as needed. Use `ui/` for components, `api/` for remote requests and cache updates, `hooks/` for React behavior, `lib/` for logic and integrations, `utils/` for pure helpers, and `config/` for declarative settings. Use `types/` for schemas and types used across segments, `stores/` for Zustand state, `assets/` for media, and `content/` for authored material such as MDX.

- Expose query options through the slice entry when routes need them. Keep React Query hooks in their query or mutation modules.
- Keep single-use types with their consumer and form schemas in the owning slice’s `types/` segment.
- Keep business state with its owner. When a store must coordinate across domains, keep typed Zustand `*.slice.ts` creators with those domains and compose them in `shared/stores/`.
- Keep media in the owner’s `assets/` directory and move it to the closest common owner as reuse grows. Use `public/img/<purpose>/` for broadly used images that need a public URL. Preserve established manifest, favicon, and Open Graph paths.
- Use `content/*.md.ts`, `content/*.md`, or `content/*.mdx` for Markdown content. Use `.md.ts` when TypeScript supplies the Markdown content. For separate translations, put the locale before the suffix, as in `home.de.md.ts`.

Keep app-wide settings in the app's top-level `config/` segment. Let the owning route define route metadata and keep page-specific inputs in the slice's `config/` or `content/`. Derive dependent values with the owner's `lib/` or workspace package. Bootstrap entry points at the source root compose slice entries and package APIs.

The [folder-suffix profiles](../tools/vite-plus/folder-suffixes.lint.ts) enforce source filenames, including `.md.ts` for TypeScript under the web app's `content/`. The [web lint config](../tools/vite-plus/tanstack-start-fsd.lint.ts) enforces import boundaries and warns when the import graph points to a closer owner. Check actual consumers and framework usage before moving a module.

## Organize the server app

Keep the API entry point in `apps/server/src/index.ts` and compose Hono in `http/app.ts`. In the separate variant, the API entry point starts the Node.js process. In a merged variant, the TanStack Start server route forwards requests to Hono. Mount endpoint groups as Hono sub-apps with `app.route()`. Keep request middleware and types under `http/` and construct the RPC and OpenAPI handlers in `orpc/`. Follow the folder suffix diagnostics for server source.

## Organize workspace packages

Group package source by capability or runtime first. A focused package can put its segments directly under `src/`. Use domain folders for [Core](core.md) and separate runtime or integration owners when consumers need distinct entry points. Keep code used by multiple owners in private `src/shared/`. In [Logger](logging.md), `client/` and `server/` own their runtime code, server framework adapters have their own folders, and request ID logic is shared across runtimes.

- Create purpose-specific segments inside each owner. Use `types/` for named types and schemas, `constants/` for fixed values, `config/` for settings, `utils/` for pure helpers, `lib/` for domain logic, and `libs/` for library integrations. Keep tests beside the owner in `__tests__/`. Put named definitions in their owner’s segment even with a single consumer. Use lint diagnostics for filename details.
- Use explicit `package.json` exports backed by `index.ts` for each public capability. Use the package root for a coherent public API and add named subpaths when consumers need a distinct capability or runtime. Export public types with the capability they describe. Use the package’s internal alias for private modules and import other packages through their declared public entries.
- Logger is the reference implementation. The [folder-suffix profiles](../tools/vite-plus/folder-suffixes.lint.ts) limit UI’s filename checks to `utils/`. Preserve UI’s shadcn import layout and i18n’s generated and handwritten entry points.

Keep app-specific work with its app owner. Ask the user where to place a credible cross-app or cross-repository capability when you can identify a second consumer or a standalone contract with a clear reuse case. State the evidence and proposed home. If that decision is likely to recur, offer a standing automatic-placement preference once.
