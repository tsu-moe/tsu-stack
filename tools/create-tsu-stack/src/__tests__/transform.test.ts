import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { pathExists } from "fs-extra";
import { describe, expect, it, onTestFinished } from "vite-plus/test";

import { buildReproducibleCommand, transformTemplate } from "#@/transform";
import { type ProjectInput, type ResolvedTemplate } from "#@/types";

const input: ProjectInput = {
  displayName: "Moon Garden",
  dryRun: false,
  git: false,
  install: false,
  projectDirectory: "moon-garden",
  projectName: "moon-garden",
  scope: "@moon-garden",
  setup: "none",
  variant: "cloudflare-d1"
};

const template: ResolvedTemplate = {
  branch: "variant/merged-cloudflare-d1",
  commit: "a".repeat(40),
  requestedRef: "variant/merged-cloudflare-d1",
  variant: "cloudflare-d1"
};

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "create-tsu-stack-transform-"));
  onTestFinished(() => rm(root, { force: true, recursive: true }));
  const files: Record<string, string> = {
    ".github/CONTRIBUTING.md":
      "# Contributing\n\n## Commit Conventions\n\nUse Conventional Commits.\n\n" +
      "## Scaffolding CLI\n\nSee [CLI](../.agents/cli.md).\n\n### Release\n\nRun the release from main.\n\n" +
      "## Pull Request Process\n\nOpen a pull request.\n",
    ".github/README.md": '<a href="upstream">tsu!stack</a> alt="tsu!stack Logo"',
    ".github/workflows/ci.yml": "template maintainer CI",
    ".github/workflows/release.yml": "template package release",
    "AGENTS.md": "# tsu-stack\nUse @tsu-stack/core.\n\n- [Scaffolding CLI](.agents/cli.md).\n",
    "apps/web/src/config/app.config.ts": 'export const app = { longName: "The tsu!stack", shortName: "tsu!stack" }',
    "apps/web/src/config/site-discovery.config.ts":
      'export const siteDiscovery: SiteDiscoveryConfig = {\n  contentSignals: { search: "yes" }\n};\n' +
      'export const siteDiscoveryPaths = { robots: "/robots.txt" };\n',
    "apps/web/wrangler.jsonc":
      '{\n  // Worker identity\n  "name": "tsu-stack",\n  "d1_databases": [{ "binding": "DB", "database_name": "tsu-stack-db", "database_id": "00000000-0000-0000-0000-000000000000" }]\n}\n',
    "docker-compose.yaml": "name: tsu-stack\nvolumes:\n  tsu-stack-data:\n",
    "package.json":
      '{"name":"tsu-stack","private":true,"type":"module","scripts":{"release":"node tools/create-tsu-stack/scripts/release.mjs"},"dependencies":{"@react/example":"1.0.0","@tsu-stack/core":"workspace:*"}}',
    "packages/env/.env.example":
      'DATABASE_URL="postgres://postgres:postgres@localhost:5432/tsu-stack"\nVITE_SERVER_URL="http://localhost:5000/server"\n',
    "packages/api/src/routers/private/__tests__/index.test.ts": "export {};",
    "packages/api/src/server/routers/private/__tests__/index.test.ts": "export {};",
    "pnpm-workspace.yaml":
      'overrides:\r\n  "changelogithub@15.0.5>changelogen": 0.6.2\r\n  "shell-quote@1.10.0": 1.12.0\r\n'
  };
  for (const [relativePath, content] of Object.entries(files)) {
    const path = join(root, relativePath);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  return root;
}

describe("template identity transformation", () => {
  it("writes only the generated app name into the project identity", async () => {
    const root = await fixture();
    const identityPath = join(root, "apps/web/src/config/app.config.ts");
    const templateIdentity = await readFile(
      new URL("../../../../apps/web/src/config/app.config.ts", import.meta.url),
      "utf8"
    );
    await writeFile(identityPath, templateIdentity);
    const readmePath = join(root, ".github/README.md");
    await writeFile(readmePath, "# Template branding\n\n## Table of contents\n\nProject setup\n");
    const displayName = 'Project "Name" $&';
    await transformTemplate(root, { ...input, displayName }, template, "1.2.3");

    const identity = await readFile(identityPath, "utf8");
    const nameLiteral = identity.match(/export const projectIdentity: ProjectIdentity = \{\s*name: (.+?)\s*\};/)?.[1];
    expect([JSON.stringify(displayName), `'${displayName}'`]).toContain(nameLiteral);
    expect(identity).not.toContain("https://github.com/tsu-moe/");
    expect(identity).not.toContain("publishedLegalPages: true");
    expect(identity).not.toContain('"ai-train": "no"');
    expect(identity).toContain('sitemap: "/sitemap.xml"');
    const readme = await readFile(readmePath, "utf8");
    expect(readme).toContain("<h1>Project &quot;Name&quot; $&amp;</h1>");
    expect(readme).toMatch(/Generated from \[[^\]]+\]\(https:\/\/github\.com\/[^/\s)]+\/[^/\s)]+\)/u);
    expect(readme).toContain("Project setup");
    expect(readme).not.toContain("Template branding");
  });

  it("generates schema-aware CI for templates without an env example", async () => {
    const root = await fixture();
    await writeFile(join(root, ".env.schema"), "BETTER_AUTH_SECRET=\n");

    await transformTemplate(root, input, template, "1.2.3");

    const ci = await readFile(join(root, ".github/workflows/ci.yml"), "utf8");
    expect(ci).toContain("run env:types");
    expect(ci).not.toContain("packages/env");
  });

  it("renames the database in historical Varlock env examples", async () => {
    const root = await fixture();
    await writeFile(join(root, ".env.schema"), "BETTER_AUTH_SECRET=\n");
    await writeFile(
      join(root, ".env.local.example"),
      'DATABASE_URL="postgres://postgres:fixture@localhost:5432/tsu-stack"\n'
    );

    await transformTemplate(root, input, template, "1.2.3");

    expect(await readFile(join(root, ".env.local.example"), "utf8")).toContain("/moon-garden");
  });

  it("rewrites the allowlisted project identity and records provenance", async () => {
    const root = await fixture();
    await transformTemplate(root, input, template, "1.2.3");

    expect(await pathExists(join(root, "packages/api/src/routers/private/__tests__/index.test.ts"))).toBe(false);
    expect(await pathExists(join(root, "packages/api/src/server/routers/private/__tests__/index.test.ts"))).toBe(false);
    expect(await readFile(join(root, "AGENTS.md"), "utf8")).toBe("# Moon Garden\nUse @moon-garden/core.\n\n");
    expect(await readFile(join(root, ".github/CONTRIBUTING.md"), "utf8")).toBe(
      "# Contributing\n\n## Commit Conventions\n\nUse Conventional Commits.\n\n" +
        "## Pull Request Process\n\nOpen a pull request.\n"
    );
    expect(await pathExists(join(root, ".github/workflows/release.yml"))).toBe(false);
    const discoveryConfig = await readFile(join(root, "apps/web/src/config/site-discovery.config.ts"), "utf8");
    expect(discoveryConfig).toContain("export const siteDiscovery: SiteDiscoveryConfig = {};");
    expect(discoveryConfig).toContain("export const siteDiscoveryPaths");
    expect(await readFile(join(root, "pnpm-workspace.yaml"), "utf8")).toBe(
      'overrides:\r\n  "shell-quote@1.10.0": 1.12.0\r\n'
    );
    const packageJson = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
    expect(packageJson).toMatchObject({
      name: "moon-garden",
      dependencies: { "@moon-garden/core": "workspace:*", "@react/example": "1.0.0" }
    });
    expect(packageJson).not.toHaveProperty("scripts.release");
    expect(packageJson.dependencies).not.toHaveProperty(["@tsu-stack/core"]);
    const generatedCi = await readFile(join(root, ".github/workflows/ci.yml"), "utf8");
    expect(generatedCi).toMatch(
      /pnpm exec vp run check[\s\S]+pnpm exec vp run test:unit:run[\s\S]+pnpm exec vp run build/
    );
    expect(generatedCi).not.toContain("create-tsu-stack");
    expect(await readFile(join(root, "apps/web/wrangler.jsonc"), "utf8")).toContain('"name": "moon-garden"');
    expect(await readFile(join(root, "apps/web/wrangler.jsonc"), "utf8")).toContain(
      '"database_name": "moon-garden-db"'
    );
    expect(await readFile(join(root, "docker-compose.yaml"), "utf8")).not.toContain("tsu-stack");
    expect(await readFile(join(root, "packages/env/.env.example"), "utf8")).toContain(
      "http://localhost:3000/web/server"
    );

    const metadata = JSON.parse(await readFile(join(root, ".tsu-stack.jsonc"), "utf8"));
    expect(metadata).toMatchObject({
      cliVersion: "1.2.3",
      displayName: "Moon Garden",
      scope: "@moon-garden",
      source: { commit: "a".repeat(40) },
      variant: "cloudflare-d1"
    });
    expect(metadata.reproducibleCommand).toContain(`--ref '${"a".repeat(40)}'`);
    expect(await readFile(join(root, ".github/README.md"), "utf8")).toContain('href="upstream"');
  });

  it("removes the legacy CLI breadcrumb without dropping surrounding guidance", async () => {
    const root = await fixture();
    const agentsPath = join(root, "AGENTS.md");
    await writeFile(
      agentsPath,
      "# tsu-stack\r\n\r\n- [Testing](.agents/testing.md).\r\n- Scaffolding work: [CLI](.agents/cli.md).\r\n",
      "utf8"
    );

    await transformTemplate(root, input, template, "1.2.3");

    expect(await readFile(agentsPath, "utf8")).toBe("# Moon Garden\r\n\r\n- [Testing](.agents/testing.md).\r\n");
  });

  it("keeps neutral project conventions and removes upstream-only fixtures", async () => {
    const root = await fixture();
    const agentsPath = join(root, "AGENTS.md");
    const conventions = "# Project conventions\n\n- [Testing](.agents/testing.md).\n";
    await writeFile(agentsPath, conventions, "utf8");
    const maintainerPaths = [
      ".agents/cli.md",
      "apps/web/__e2e__/auth-forms.spec.ts",
      "apps/web/__e2e__/mobile-account.spec.ts",
      "apps/web/__e2e__/mobile-nav.spec.ts",
      "apps/web/__e2e__/production.starter-content.spec.ts",
      "tools/create-tsu-stack/MAINTAINING.md"
    ];
    for (const maintainerPath of maintainerPaths) {
      const file = join(root, maintainerPath);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, "Maintainer only", "utf8");
    }

    await transformTemplate(root, input, template, "1.2.3");

    expect(await readFile(agentsPath, "utf8")).toBe(conventions);
    for (const maintainerPath of maintainerPaths) {
      expect(await pathExists(join(root, maintainerPath))).toBe(false);
    }
    expect(await pathExists(join(root, "tools/create-tsu-stack"))).toBe(false);
  });

  it("quotes replay command arguments for a POSIX shell", () => {
    const command = buildReproducibleCommand(
      {
        ...input,
        displayName: "$(id) $VAR `uname`",
        projectDirectory: "project dir",
        scope: "@scope's team"
      },
      template,
      "1.2.3"
    );

    expect(command).toBe(
      "vpx create-tsu-stack@1.2.3 'project dir' --display-name '$(id) $VAR `uname`' --scope '@scope'\\''s team' --variant 'cloudflare-d1' --no-install --no-git --setup 'none' --ref '" +
        "a".repeat(40) +
        "' --yes"
    );
  });

  it("escapes a free-text display name for app config and README markup", async () => {
    const displayName = 'My "Quoted" $& <App> \\ Co';
    const root = await fixture();
    await transformTemplate(root, { ...input, displayName }, template, "1.2.3");

    expect(await readFile(join(root, "AGENTS.md"), "utf8")).toContain(`# ${displayName}\n`);
    const appConfig = await readFile(join(root, "apps/web/src/config/app.config.ts"), "utf8");
    expect(appConfig).toContain(`longName: ${JSON.stringify(displayName)}`);
    expect(appConfig).toContain(`shortName: ${JSON.stringify(displayName)}`);
    expect(await readFile(join(root, ".github/README.md"), "utf8")).toContain(
      ">My &quot;Quoted&quot; $&amp; &lt;App&gt; \\ Co</a>"
    );
  });

  it("formats source files after replacing the workspace scope", async () => {
    const root = await fixture();
    const sourcePath = join(root, "apps/web/src/example.ts");
    await mkdir(dirname(sourcePath), { recursive: true });
    await writeFile(
      sourcePath,
      'import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@tsu-stack/ui/components/field";\n'
    );

    await transformTemplate(root, { ...input, scope: "@generated-tsu-stack" }, template, "1.2.3");

    expect(await readFile(sourcePath, "utf8")).toBe(`import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator
} from "@generated-tsu-stack/ui/components/field";
`);
  });
});
