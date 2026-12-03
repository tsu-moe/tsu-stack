import { defineConfig } from "vite-plus";

const buildExecutable = process.env.BUILD_EXE === "true";

export default defineConfig({
  pack: {
    clean: true,
    copy: "../../packages/db/migrations",
    deps: {
      // tsdown <0.23 compatibility: resolve external dependency subpaths.
      // Remove to preserve subpath imports as written (the new default).
      // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
      resolveDepSubpath: true,
      alwaysBundle: [/./],
      onlyBundle: false
    },
    dts: false,
    entry: "./src/index.ts",
    exe: buildExecutable,
    format: "esm",
    minify: true,
    outDir: "./.output",
    sourcemap: !buildExecutable
  },
  test: {
    fsModuleCache: false,
    include: ["src/**/__tests__/*.test.ts"],
    testTimeout: 10_000
  }
});
