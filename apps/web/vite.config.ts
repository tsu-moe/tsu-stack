import { resolve } from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import { ohImage } from "@lonik/oh-image/plugin";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web/env.isomorphic";
import { ENV_WEB_SERVER } from "@tsu-stack/env/web/env.server";
import { locales } from "@tsu-stack/i18n/runtime";
import { paraglideVitePlugin } from "@tsu-stack/i18n/vite/plugin";

import { type FileRouteTypes } from "@/routeTree.gen";

const WEB_BASE_PATH = new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL).pathname;

/**
 * IMPORTANT: We define this explicitly here instead of crawling from the root (/) because
 * crawling can sometimes miss i18n routes that are not directly linked from the root.
 * We type it as FileRouteTypes['fullPaths'][] since prerender needs to have the `/` suffix or else we will get `Error: redirect count exceeded` on build.
 */
const ROUTES_TO_PRERENDER: FileRouteTypes["fullPaths"][] = [
  "/{-$locale}/",
  "/{-$locale}/create-an-account/",
  "/{-$locale}/sign-in/",
  "/{-$locale}/terms-of-service/",
  "/{-$locale}/privacy-policy/",
  "/sitemap.xml",
  "/robots.txt"
];

const PAGES_PRERENDER_CONFIG = [
  // Also prerender the default locale without the locale prefix
  ...ROUTES_TO_PRERENDER.map((path) => {
    return {
      path: path.replace("{-$locale}/", ""),
      prerender: { enabled: true }
    };
  }),
  // Prerender all locales with their locale prefix (including base locale since the prefix is removed on the client via router)
  ...locales.flatMap((loc) =>
    ROUTES_TO_PRERENDER.map((path) => {
      return {
        path: path.replace("{-$locale}", loc),
        prerender: { enabled: true }
      };
    })
  )
];

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        banner: '"use client";'
      }
    }
  },
  run: {
    tasks: {
      build: {
        command: "cross-env IS_BUILD=true pnpm dotenvx run -f ../../packages/env/.env -- vp build",
        dependsOn: ["@tsu-stack/i18n#build"],
        cache: {
          // Vite Task forwards these inputs to the build command.
          env: [
            "NODE_ENV",
            "VITE_SERVER_URL",
            "VITE_WEB_URL",
            "VITE_IMGPROXY_URL",
            "VITE_IMGPROXY_SIGNATURE",
            "SOURCE_COMMIT",
            "BETTER_AUTH_SECRET",
            "DATABASE_URL"
          ]
        }
      }
    }
  },

  /**
   * FIXME: This is needed for prerendering to work in Docker Compose builds
   * @see {@link https://github.com/TanStack/router/issues/6275}
   */
  preview: {
    host: "127.0.0.1"
  },
  base: WEB_BASE_PATH,
  // Restart the dev server when env files in this directory change
  envDir: resolve(import.meta.dirname, "../../packages/env"),
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src")
    },
    tsconfigPaths: true
  },
  environments: {
    ssr: {
      optimizeDeps: {
        /**
         * Force React and its SSR entrypoints to be pre-bundled in the initial optimization pass.
         * Without this, the Cloudflare SSR environment can load React from both Vite's
         * dependency cache and the workspace package path, which creates separate hook
         * dispatchers and results in an "Invalid hook call" in dev.
         * Track this GitHub issue for updates:
         * @see {@link https://github.com/TanStack/router/issues/7119}
         */
        include: ["react", "react-dom", "react-dom/server", "react/jsx-runtime", "react/jsx-dev-runtime"]
      }
    }
  },
  define: {
    __BUILD_NODE_ENV__: JSON.stringify(ENV_WEB_SERVER.NODE_ENV),
    __BUILD_SOURCE_COMMIT__: JSON.stringify(ENV_WEB_SERVER.SOURCE_COMMIT)
  },
  server: {
    port: 3000
  },
  plugins: [
    devtools({
      consolePiping: { enabled: false }
    }),
    mdx(),
    cloudflare({
      viteEnvironment: { name: "ssr" },
      // Workers need explicit runtime bindings for values read through process.env.
      config: (workerConfig) => {
        return {
          assets: {
            ...workerConfig.assets,
            // Keep Cloudflare's static-asset router aligned with Vite's configured base.
            // This is resolved at build time so root and subdirectory deployments use the
            // same client output without copying assets after the build.
            base_path: new URL(ENV_WEB_ISOMORPHIC.VITE_WEB_URL).pathname
          },
          vars: { NODE_ENV: ENV_WEB_SERVER.NODE_ENV, SOURCE_COMMIT: ENV_WEB_SERVER.SOURCE_COMMIT }
        };
      }
    }),
    tanstackStart({
      pages: PAGES_PRERENDER_CONFIG,
      prerender: {
        enabled: true,
        // Only prerender paths defined in the PAGES_PRERENDER_CONFIG object
        autoStaticPathsDiscovery: false,
        // Disable crawling to avoid missing i18n routes, we are explicitly defining them in PAGES_PRERENDER_CONFIG
        crawlLinks: false
      },
      server: {
        build: {
          // Don't allow changing of process.env.NODE_ENV at runtime
          staticNodeEnv: true
        }
      }
    }),
    viteReact({ compiler: true }),
    paraglideVitePlugin({
      basePath: WEB_BASE_PATH
    }),
    tailwindcss(),
    ohImage({
      pl_show: true,
      transforms: {
        format: "webp",
        quality: 80
      }
    })
  ]
});
