# @tsu-stack/i18n

## Usage

### TanStack Start

Add `paraglideVitePlugin` to your Vite config. Pass the same base path to Vite and the plugin so Paraglide can resolve locales under the app's mount path. For example, with the base path `/web`, the locale in `/web/de/privacy-policy` is `de`.

```ts
import { defineConfig } from "vite-plus";
import { paraglideVitePlugin } from "@tsu-stack/i18n/vite/plugin";

const basePath = "/web";

export default defineConfig({
	base: basePath,
	plugins: [paraglideVitePlugin({ basePath })]
});
```

Wrap the TanStack Start request handler with `paraglideMiddleware` in `src/server.ts`.

```ts
import { paraglideMiddleware } from "@tsu-stack/i18n/server";
import handler from "@tanstack/react-start/server-entry";

export default {
  fetch(req: Request): Promise<Response> {
    return paraglideMiddleware(req, () => handler.fetch(req));
  }
};
```

See both pieces in the starter's [Vite config](../../apps/web/vite.config.ts) and [server entry](../../apps/web/src/server.ts).
