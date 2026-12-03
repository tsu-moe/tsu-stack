import { resolve } from "node:path";

import { ohImage } from "@lonik/oh-image/plugin";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockCloudflareVitePlugin } from "@varlock/cloudflare-integration";
import viteReact from "@vitejs/plugin-react";
import { ENV } from "varlock/env";
import { defineConfig, mergeConfig } from "vite-plus";

import { locales } from "@tsu-stack/i18n/runtime";
import { paraglideVitePlugin } from "@tsu-stack/i18n/vite/plugin";
import { getNegotiatedPagePaths } from "@tsu-stack/seo/discovery";
import { generatePrivateSourceMaps } from "@tsu-stack/vite-plus/generate-private-source-maps.plugin";

import { type FileRouteTypes } from "@/routeTree.gen";

import { publicMarkdownPaths, siteDiscoveryPaths } from "./src/config/app.config";

const WEB_BASE_PATH = new URL(ENV.VITE_WEB_URL).pathname;
const NEGOTIATED_PAGE_PATHS = getNegotiatedPagePaths(WEB_BASE_PATH, Object.values(publicMarkdownPaths), locales);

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

const config = defineConfig({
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
    },
    ssr: {
      optimizeDeps: {
        // Pre-bundle React and the renderer together. https://github.com/TanStack/router/issues/7119
        include: ["react", "react-dom", "react-dom/server", "react/jsx-runtime", "react/jsx-dev-runtime"]
      }
    }
  },
  run: {
    tasks: {
      build: {
        command:
          "cross-env NODE_ENV=production IS_BUILD=true BETTER_AUTH_SECRET=tsu-stack-build-only-better-auth-secret DATABASE_URL=postgresql://unused:unused@127.0.0.1:1/build varlock run -- vp build",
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
    __BUILD_SOURCE_COMMIT__: JSON.stringify(process.env.SOURCE_COMMIT?.trim() ? process.env.SOURCE_COMMIT : "unknown")
  },
  plugins: [
    devtools({
      consolePiping: { enabled: false }
    }),
    mdx(),
    varlockCloudflareVitePlugin({
      viteEnvironment: { name: "ssr" },
      config: (workerConfig) => {
        return {
          assets: {
            ...workerConfig.assets,
            // Keep Cloudflare's static-asset router aligned with Vite's configured base.
            // This is resolved at build time so root and subdirectory deployments use the
            // same client output without copying assets after the build.
            base_path: WEB_BASE_PATH,
            binding: "ASSETS",
            run_worker_first: NEGOTIATED_PAGE_PATHS
          }
        };
      }
    }),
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

export default defineConfig(({ command, isPreview }) => {
  if (isPreview && process.env.IS_BUILD !== "true") {
    throw new Error("Run vp run preview to preview the Worker without writing credentials to the build output.");
  }
  if (command === "serve" && !isPreview) {
    return mergeConfig(config, {
      resolve: {
        alias: [
          {
            // Filesystem imports bypass Vite's optimized entry for the bare React specifier.
            find: /^.*[/\\]node_modules[/\\]react[/\\](?:index\.js|cjs[/\\]react\.development\.js)(?:\?v=\w+)?$/u,
            replacement: "react"
          }
        ]
      }
    });
  }
  return config;
});
