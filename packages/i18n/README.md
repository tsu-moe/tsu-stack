# @tsu-stack/i18n

## Usage

### TanStack Start

In your Vite config, use the same base path for Vite and `paraglideVitePlugin`. With `/web` as the base path, Paraglide resolves `/web/de/privacy-policy` to the locale `de`.

```ts
import { defineConfig } from "vite-plus";
import { paraglideVitePlugin } from "@tsu-stack/i18n/vite/plugin";

const basePath = "/web";

export default defineConfig({
	base: basePath,
	plugins: [paraglideVitePlugin({ basePath })]
});
```

In `src/server.ts`, wrap the TanStack Start request handler with `paraglideMiddleware`.

```ts
import { paraglideMiddleware } from "@tsu-stack/i18n/server";
import handler from "@tanstack/react-start/server-entry";

export default {
  fetch(req: Request): Promise<Response> {
    return paraglideMiddleware(req, () => handler.fetch(req));
  }
};
```

See the starter's [Vite config](../../apps/web/vite.config.ts) and [server entry](../../apps/web/src/server.ts).
