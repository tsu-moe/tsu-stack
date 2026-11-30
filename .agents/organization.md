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

## Organize a slice

Create segments as needed. Use `ui/` for components, `api/` for remote requests and cache updates, `hooks/` for React behavior, `lib/` for logic and integrations, `utils/` for pure helpers, and `config/` for declarative settings. Use `types/` for schemas and types used across segments, `stores/` for Zustand state, `assets/` for media, and `content/` for authored material such as MDX.

- Use `*.query.ts` and `*.mutation.ts` for Query modules, and expose query options through the barrel when routes need them. Use `*.store.ts` and `*.config.ts` for stores and config.
- Name dedicated React hook modules `use-*.hook.ts`. Keep query and mutation hooks in their respective modules.
- Keep single-use types with their consumer. Use `types/index.ts` for shared types or split by subject with `*.type.ts` filenames. Keep auth Zod schemas in `types/`. Name a single module `<slice>.types.ts` or split by subject with `<subject>.type.ts`.
- Keep business state with its owner. When a store must coordinate across domains, keep typed Zustand `*.slice.ts` creators with those domains and compose them in `shared/stores/`.
- Keep media in the owner’s `assets/` directory and move it to the closest common owner as reuse grows. Use `public/img/<purpose>/` for broadly used images that need a public URL. Preserve established manifest, favicon, and Open Graph paths.

Keep app-wide settings in the app’s top-level `config/` segment and bootstrap entry points at the source root.

## Organize the server app

Keep process startup in `apps/server/src/index.ts` and compose Hono in `http/app.ts`. Mount endpoint groups as Hono sub-apps with `app.route()`. Keep request middleware and types under `http/` and construct the RPC and OpenAPI handlers in `orpc/`. Follow the folder suffix diagnostics for server source.

## Organize workspace packages

Group package source by capability or runtime first. A focused package can put its segments directly under `src/`. Use domain folders for [Core](core.md) and separate runtime or integration owners when consumers need distinct entry points. Keep code used by multiple owners in private `src/shared/`. In [Logger](logging.md), `client/` and `server/` own their runtime code, server framework adapters have their own folders, and request ID logic is shared across runtimes.

- Create purpose-specific segments inside each owner. Use `types/` for named types and schemas, `constants/` for fixed values, `config/` for settings, `utils/` for pure helpers, `lib/` for domain logic, and `libs/` for library integrations. Keep tests beside the owner in `__tests__/`. Put named definitions in their owner’s segment even with a single consumer. Use lint diagnostics for filename details.
- Use explicit `package.json` exports backed by `index.ts` for each public capability. Use the package root for a coherent public API and add named subpaths when consumers need a distinct capability or runtime. Export public types with the capability they describe. Use the package’s internal alias for private modules and import other packages through their declared public entries.
- The [workspace config](../vite.config.ts) shows which lint profiles are active. Logger is the reference implementation. Preserve UI’s shadcn import layout and limit its filename checks to `utils/` when enabling them. Preserve i18n’s generated and handwritten entry points and layout.

Keep app-specific work with its app owner. Ask the user where to place a credible cross-app or cross-repository capability when you can identify a second consumer or a standalone contract with a clear reuse case. State the evidence and proposed home. If that decision is likely to recur, offer a standing automatic-placement preference once.
