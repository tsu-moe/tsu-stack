import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { type OxlintConfig } from "vite-plus/lint";
import { expect, it } from "vite-plus/test";

const plugin = fileURLToPath(new URL("../index.ts", import.meta.url)).replaceAll("\\", "/");
const fromVitePlus = createRequire(import.meta.resolve("vite-plus/lint"));
const oxlint = join(dirname(fromVitePlus.resolve("oxlint/package.json")), "bin/oxlint");

function fixture(files: Record<string, string>, run: (root: string) => void) {
  const root = mkdtempSync(join(tmpdir(), "module-boundaries-lint-"));
  try {
    for (const [path, source] of Object.entries(files)) {
      const file = join(root, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, source);
    }
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function lint(root: string, rules: OxlintConfig["rules"], paths = ["."]) {
  const config = join(root, ".oxlintrc.json");
  writeFileSync(config, JSON.stringify({ jsPlugins: [{ name: "module-boundaries", specifier: plugin }], rules }));
  const result = spawnSync(
    process.execPath,
    [oxlint, "--threads=1", "--config", config, "--format", "agent", ...paths],
    { cwd: root, encoding: "utf8", timeout: 25_000 }
  );
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout + result.stderr };
}

it("checks index-backed workspace entries from every external consumer", () => {
  fixture(
    {
      "tsconfig.json": JSON.stringify({
        compilerOptions: { paths: { "@private": ["./packages/kit/src/private.ts"] } }
      }),
      "packages/kit/package.json": JSON.stringify({
        name: "@renamed/kit",
        exports: {
          ".": "./src/index.ts",
          "./private": "./src/private.ts",
          "./domains/*": "./src/domains/*/index.ts"
        }
      }),
      "packages/kit/src/index.ts": 'export { secret as publicValue } from "./private";',
      "packages/kit/src/private.ts": "export const secret = 1;",
      "packages/kit/src/domains/user/index.ts": "export type User = { id: string };",
      "consumer/valid.ts":
        'export { publicValue } from "@renamed/kit"; export type { User } from "@renamed/kit/domains/user";',
      "consumer/invalid.ts": [
        'import { secret } from "@private";',
        'export { publicValue } from "../packages/kit/src/index";',
        'export type T = typeof import("@renamed/kit/private").secret;',
        'export const dynamic = () => import("@renamed/kit/missing");',
        'export * from "@renamed/kit/private";',
        "export const result = secret;"
      ].join("\n")
    },
    (root) => {
      const { status, output } = lint(root, {
        "module-boundaries/package-public-api": ["error", { packages: ["packages/kit"] }]
      });
      expect(status).toBe(1);
      expect(output.match(/module-boundaries\(package-public-api\)/g)).toHaveLength(5);
      expect(output).toContain("@renamed/kit");
      expect(output).toContain("@private");
    }
  );
});

it("accepts a public package entry when resolution uses its real path", () => {
  fixture(
    {
      "packages/kit/package.json": JSON.stringify({
        name: "@renamed/kit",
        exports: { "./server": "./src/server/index.ts" }
      }),
      "packages/kit/src/entry/index.ts": "export const log = 1;",
      "consumer/valid.ts": 'export { log } from "@renamed/kit/server";',
      "consumer/invalid.ts": 'export { log } from "../packages/kit/src/entry/index";'
    },
    (root) => {
      symlinkSync(join(root, "packages/kit/src/entry"), join(root, "packages/kit/src/server"), "junction");
      mkdirSync(join(root, "node_modules/@renamed"), { recursive: true });
      symlinkSync(join(root, "packages/kit"), join(root, "node_modules/@renamed/kit"), "junction");

      const { status, output } = lint(root, {
        "module-boundaries/package-public-api": ["error", { packages: ["packages/kit"] }]
      });
      expect(status).toBe(1);
      expect(output.match(/module-boundaries\(package-public-api\)/g)).toHaveLength(1);
      expect(output).toContain("../packages/kit/src/entry/index bypasses the public API");
    }
  );
});

it("warns only for evidenced closer owners in a targeted app lint", () => {
  fixture(
    {
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
      "src/features/auth/index.ts": 'export { shared, once } from "./ui/entry"; export { local } from "./ui/local";',
      "src/features/auth/ui/entry.ts": "export const shared = 1; export const once = 2;",
      "src/features/auth/ui/local.ts": "export const local = 3;",
      "src/features/auth/ui/invalid.ts": "export const invalid = 4;",
      "src/widgets/navbar/index.ts": 'export { nav } from "./ui/nav";',
      "src/widgets/navbar/ui/nav.ts": [
        'import { helper } from "./helper";',
        'export async function nav() { const auth = await import("@/features/auth"); return auth.shared + helper; }'
      ].join("\n"),
      "src/widgets/navbar/ui/helper.ts": "export const helper = 1;",
      "src/pages/home/ui/home.ts": [
        'import { local, once, shared } from "@/features/auth";',
        'import { nav } from "@/widgets/navbar";',
        "export const home = { local, once, shared, nav };"
      ].join("\n"),
      "src/pages/other/ui/other.ts": 'export { nav } from "@/widgets/navbar";',
      "src/pages/other/__tests__/owner.test.ts": 'export { local } from "@/features/auth";',
      "src/entities/bad/ui/bad.ts": 'export { invalid } from "@/features/auth/ui/invalid";',
      "src/shared/providers/bootstrap.ts": "export const bootstrap = 1;",
      "src/routes/__root.tsx": 'import { bootstrap } from "@/shared/providers/bootstrap"; export { bootstrap };',
      "src/shared/lib/route-entity.ts": "export const routeEntity = 1;",
      "src/shared/lib/layout.ts": "export const layout = 1;",
      "src/routes/sign-in/index.tsx":
        'import { routeEntity } from "@/shared/lib/route-entity"; export { routeEntity };',
      "src/routes/(group)/route.tsx": 'import { layout } from "@/shared/lib/layout"; export { layout };'
    },
    (root) => {
      const { status, output } = lint(root, { "module-boundaries/closer-web-owner": ["warn", { src: "src" }] }, [
        "src/features",
        "src/widgets",
        "src/shared"
      ]);
      expect(status).toBe(0);
      expect(output.match(/module-boundaries\(closer-web-owner\)/g)).toHaveLength(2);
      expect(output).toContain("features/auth/ui/local.ts");
      expect(output).toContain("pages/home/ui/");
      expect(output).toContain("the page slice for routes/sign-in/index.tsx");
    }
  );
});

it("withholds placement when an opaque namespace could have other consumers", () => {
  fixture(
    {
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }),
      "src/features/auth/index.ts": 'export { login } from "./lib/login";',
      "src/features/auth/lib/login.ts": "export const login = () => true;",
      "src/pages/home/ui/page.ts": 'import { login } from "@/features/auth"; export const home = login();',
      "src/pages/other/ui/page.ts": 'export const deferred = () => import("@/features/auth");'
    },
    (root) => {
      const { status, output } = lint(root, { "module-boundaries/closer-web-owner": ["warn", { src: "src" }] });
      expect(status).toBe(0);
      expect(output).not.toContain("closer-web-owner");
    }
  );
});
