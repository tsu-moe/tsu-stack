import { cp } from "node:fs/promises";
import { resolve } from "node:path";

import { ohImage } from "@lonik/oh-image/plugin";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockVitePlugin } from "@varlock/vite-integration";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { ENV } from "varlock/env";
import { defineConfig } from "vite-plus";

import { locales } from "@tsu-stack/i18n/runtime";
import { paraglideVitePlugin } from "@tsu-stack/i18n/vite/plugin";
import { generatePrivateSourceMaps } from "@tsu-stack/vite-plus/generate-private-source-maps.plugin";

import { type FileRouteTypes } from "@/routeTree.gen";

import { siteDiscoveryPaths } from "./src/config/app.config";

const WEB_BASE_PATH = new URL(ENV.VITE_WEB_URL).pathname;

/**
 * List localized entry paths explicitly because crawling can miss them.
 * Preserve each path's trailing slash to avoid prerender redirect loops.
 */
const LOCALIZED_ROUTES_TO_PRERENDER: FileRouteTypes["fullPaths"][] = [
  "/{-$locale}/",
  "/{-$locale}/create-an-account/",
  "/{-$locale}/sign-in/",
  "/{-$locale}/terms-of-service/",
  "/{-$locale}/privacy-policy/"
];

const PAGES_PRERENDER_CONFIG = [
  ...Object.values(siteDiscoveryPaths),
  ...["", ...locales].flatMap((locale) =>
    LOCALIZED_ROUTES_TO_PRERENDER.map((path) => path.replace("/{-$locale}", locale ? `/${locale}` : ""))
  )
].map((path) => {
  return { path, prerender: { enabled: true } };
});

export default defineConfig({
  environments: {
    client: {
      build: {
        sourcemap: "hidden",
        rolldownOptions: {
          output: {
            banner: '"use client";'
          }
        }
      }
    }
  },
  run: {
    tasks: {
      build: {
        command: "cross-env NODE_ENV=production IS_BUILD=true varlock run -- vp build",
        dependsOn: ["@tsu-stack/i18n#build"],
        // Vite+ automatic file tracking currently fails to update this task's cache on Windows
        // when generated and symlinked workspace files change. The build remains fully verified;
        // only the unstable task-cache write is disabled.
        cache: false
      }
    }
  },

  // Bind the prerender preview to IPv4 loopback in Docker. https://github.com/TanStack/router/issues/6275
  preview: {
    host: "127.0.0.1"
  },
  base: WEB_BASE_PATH,
  envDir: false,
  envPrefix: [],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src")
    },
    tsconfigPaths: true
  },
  server: {
    port: 3000
  },
  define: {
    __BUILD_ENABLE_OPEN_API_DOCS__: JSON.stringify(process.env.ENABLE_OPEN_API_DOCS === "true"),
    __BUILD_SOURCE_COMMIT__: JSON.stringify(
      process.env.SOURCE_COMMIT === "" ? "unknown" : (process.env.SOURCE_COMMIT ?? "unknown")
    )
  },
  plugins: [
    varlockVitePlugin({ ssrInjectMode: "init-only" }),
    devtools({
      consolePiping: { enabled: false }
    }),
    mdx(),
    tanstackStart({
      pages: PAGES_PRERENDER_CONFIG,
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false
      },
      server: {
        build: {
          staticNodeEnv: true
        }
      }
    }),
    viteReact({ compiler: true }),
    paraglideVitePlugin({
      basePath: WEB_BASE_PATH
    }),
    nitro({
      baseURL: WEB_BASE_PATH,
      sourcemap: true,
      rolldownConfig: {
        onLog(level, log, forward) {
          // Nitro bundles ordinary SSR here. These dependencies' RSC markers have no effect in that bundle.
          if (
            level === "warn" &&
            log.code === "MODULE_LEVEL_DIRECTIVE" &&
            log.message.includes('"use client"') &&
            /(?:^|\/)node_modules\/(?:@tanstack\/react-(?:form|hotkeys|query|router)|next-themes)\//.test(
              log.id?.replaceAll("\\", "/") ?? ""
            )
          ) {
            return;
          }
          forward(level, log);
        }
      },
      routeRules: {
        "/**": {
          headers: {
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "X-Frame-Options": "SAMEORIGIN",
            ...(ENV.VITE_WEB_URL.startsWith("https:")
              ? { "Strict-Transport-Security": "max-age=15552000; includeSubDomains" }
              : {})
          }
        }
      },
      // CSP and Permissions-Policy need policies tailored to the deployed integrations.
      // Trace React for standalone Nitro builds. https://github.com/nitrojs/nitro/issues/4171
      traceDeps: ["react", "react-dom"],
      hooks: {
        compiled: async (nitro) => {
          await cp(
            resolve(import.meta.dirname, "../../packages/db/migrations"),
            resolve(nitro.options.output.serverDir, "migrations"),
            { recursive: true }
          );
        }
      }
    }),
    tailwindcss(),
    ohImage({
      pl_show: true,
      transforms: {
        format: "webp",
        quality: 80
      }
    }),
    generatePrivateSourceMaps()
  ]
});
