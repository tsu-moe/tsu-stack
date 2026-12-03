import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, it } from "vite-plus/test";

const fromVitePlus = createRequire(import.meta.resolve("vite-plus/lint"));
const oxlint = join(dirname(fromVitePlus.resolve("oxlint/package.json")), "bin/oxlint");

it("applies default or replacement folder rules through Oxlint", { timeout: 30_000 }, () => {
  const root = mkdtempSync(join(tmpdir(), "folder-suffixes-"));
  try {
    const files = [
      "web/types/user.ts",
      "web/types/index.ts",
      "web/types/__tests__/user.test.ts",
      "web/config/navigation.config.tsx",
      "web/api/lookup.query.ts",
      "web/api/save.mutation.ts",
      "web/api/cache.ts",
      "web/libs/redis.ts",
      "web/__e2e__/home.ts",
      "api/src/client.ts",
      "ui/types/card.ts",
      "ui/utils/format.js",
      "ui/utils/valid.util.ts",
      "tooling/types/options.ts"
    ];
    for (const file of files) {
      const target = join(root, file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, "export {}");
    }

    const plugin = fileURLToPath(new URL("../index.ts", import.meta.url)).replaceAll("\\", "/");
    const config = join(root, ".oxlintrc.json");
    writeFileSync(
      config,
      JSON.stringify({
        jsPlugins: [{ name: "suffixes", specifier: plugin }],
        overrides: [
          { files: ["web/**"], rules: { "suffixes/filename": ["error", { root: join(root, "web") }] } },
          { files: ["api/**"], rules: { "suffixes/filename": ["error", { root: join(root, "api") }] } },
          {
            files: ["ui/**"],
            rules: {
              "suffixes/filename": [
                "error",
                { root: join(root, "ui"), folders: [{ pattern: "**/utils/**", suffixes: [".util.ts"] }] }
              ]
            }
          },
          { files: ["tooling/**"], rules: { "suffixes/filename": ["error", { folders: [] }] } }
        ]
      })
    );

    const lint = spawnSync(process.execPath, [oxlint, "--threads=1", "--config", config, "--format", "agent", "."], {
      cwd: root,
      encoding: "utf8",
      timeout: 25_000
    });
    if (lint.error) throw lint.error;
    const output = lint.stdout + lint.stderr;
    expect(lint.status).toBe(1);
    expect(output.match(/suffixes\(filename\)/g)).toHaveLength(5);
    expect(output).toContain("user.type.ts");
    expect(output).toContain("cache.query.ts");
    expect(output).toContain("redis.lib.ts");
    expect(output).toContain("home.spec.ts");
    expect(output).toContain("format.util.ts");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
