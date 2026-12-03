import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";

import { pathExists, remove } from "fs-extra";
import { format } from "oxfmt";
import { z } from "zod";

import { getBaseFormatOptions } from "@tsu-stack/vite-plus/base-config.fmt";

import { d1DatabaseName } from "./cloudflare";
import { usesVarlock } from "./environment";
import { generatedCiWorkflow } from "./generated-ci";
import { SOURCE_REPOSITORY } from "./github";
import { type ProjectInput, type ResolvedTemplate } from "./types";
import { VARIANTS } from "./variants";

const TEXT_EXTENSIONS = new Set([
  ".css",
  ".dockerignore",
  ".env",
  ".example",
  ".html",
  ".js",
  ".json",
  ".jsonc",
  ".md",
  ".mjs",
  ".sql",
  ".svg",
  ".toml",
  ".ts",
  ".tsx",
  ".txt",
  ".yaml",
  ".yml"
]);

const TEXT_FILENAMES = new Set([".dockerignore", ".gitignore", ".npmrc", ".env.schema", "Dockerfile", "LICENSE"]);

const FORMATTABLE_SOURCE_EXTENSIONS = new Set([".js", ".mjs", ".ts", ".tsx"]);

const PACKAGE_DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies"
] as const;

const PACKAGE_MANIFEST_SCHEMA = z.record(z.string(), z.json());
const PACKAGE_DEPENDENCIES_SCHEMA = z.record(z.string(), z.string());
const RELEASE_DEPENDENCY_OVERRIDE =
  /^[ \t]+["']?changelogithub(?:@[^>\r\n]+)?>changelogen["']?[ \t]*:[^\r\n]*(?:\r?\n|$)/gmu;
const PARAGLIDE_FALLOW_IGNORE = '"packages/i18n/src/paraglide/**"';

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".output") {
      continue;
    }
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

function isTextFile(path: string): boolean {
  const name = path.split(/[\\/]/u).at(-1) ?? "";
  return TEXT_FILENAMES.has(name) || TEXT_EXTENSIONS.has(extname(name));
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function quotePosixShellArgument(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

async function replaceInFile(path: string, replacer: (content: string) => string): Promise<boolean> {
  if (!(await pathExists(path))) return false;
  const content = await readFile(path, "utf8");
  const next = replacer(content);
  if (next === content) return false;
  await writeFile(path, next, "utf8");
  return true;
}

async function formatTransformedSources(root: string, paths: string[], scope: string): Promise<void> {
  const options = getBaseFormatOptions({ scope, sortTailwindcss: false });
  for (const path of paths) {
    const source = await readFile(path, "utf8");
    const result = await format(path, source, options);
    if (result.errors.length > 0) {
      throw new Error(
        `Could not format transformed source ${relative(root, path)}: ${result.errors.map((error) => error.message).join("; ")}`
      );
    }
    if (result.code !== source) await writeFile(path, result.code, "utf8");
  }
}

async function normalizePackageManifests(root: string): Promise<void> {
  const packagePaths = (await listFiles(root)).filter((path) => path.endsWith("package.json"));
  for (const path of packagePaths) {
    const packageJsonResult = PACKAGE_MANIFEST_SCHEMA.safeParse(JSON.parse(await readFile(path, "utf8")));
    if (!packageJsonResult.success) {
      throw new Error(`The generated template has an invalid package manifest: ${path}`);
    }
    const packageJson = packageJsonResult.data;
    for (const field of PACKAGE_DEPENDENCY_FIELDS) {
      const dependenciesResult = PACKAGE_DEPENDENCIES_SCHEMA.safeParse(packageJson[field]);
      if (!dependenciesResult.success) continue;
      const sortedDependencies: [string, string][] = [];
      for (const entry of Object.entries(dependenciesResult.data)) {
        const insertionIndex = sortedDependencies.findIndex(([name]) => entry[0].localeCompare(name) < 0);
        if (insertionIndex === -1) sortedDependencies.push(entry);
        else sortedDependencies.splice(insertionIndex, 0, entry);
      }
      packageJson[field] = Object.fromEntries(sortedDependencies);
    }
    await writeFile(path, `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
  }
}

export function buildReproducibleCommand(input: ProjectInput, template: ResolvedTemplate, cliVersion: string): string {
  const args = [
    `vpx create-tsu-stack@${cliVersion}`,
    quotePosixShellArgument(input.projectDirectory),
    "--display-name",
    quotePosixShellArgument(input.displayName),
    "--scope",
    quotePosixShellArgument(input.scope),
    "--variant",
    quotePosixShellArgument(input.variant),
    input.install ? "--install" : "--no-install",
    input.git ? "--git" : "--no-git",
    "--setup",
    quotePosixShellArgument(input.setup),
    "--ref",
    quotePosixShellArgument(template.commit),
    "--yes"
  ];
  return args.join(" ");
}

export async function transformTemplate(
  root: string,
  input: ProjectInput,
  template: ResolvedTemplate,
  cliVersion: string
): Promise<void> {
  await remove(join(root, "tools", "create-tsu-stack"));
  await remove(join(root, ".agents", "cli.md"));
  await remove(join(root, ".github", "workflows", "release.yml"));
  await remove(join(root, ".github", "scripts", "scaffold"));
  for (const spec of [
    "auth-forms.spec.ts",
    "mobile-account.spec.ts",
    "mobile-nav.spec.ts",
    "production.starter-content.spec.ts"
  ]) {
    await remove(join(root, "apps", "web", "__e2e__", spec));
  }
  await remove(join(root, "packages", "api", "src", "routers", "private", "__tests__", "index.test.ts"));
  await remove(join(root, "packages", "api", "src", "server", "routers", "private", "__tests__", "index.test.ts"));
  await remove(join(root, "pnpm-lock.yaml"));
  await replaceInFile(join(root, "apps", "web", "src", "config", "site-discovery.config.ts"), (content) =>
    content.replace(/^(export const siteDiscovery: SiteDiscoveryConfig = )\{[\s\S]*?^\};/mu, "$1{};")
  );
  await replaceInFile(join(root, "pnpm-workspace.yaml"), (content) => content.replace(RELEASE_DEPENDENCY_OVERRIDE, ""));
  await replaceInFile(join(root, ".fallowrc.jsonc"), (content) =>
    content.includes(PARAGLIDE_FALLOW_IGNORE)
      ? content
      : content.replace(/("ignorePatterns"\s*:\s*\[)(?=")/u, `$1${PARAGLIDE_FALLOW_IGNORE}, `)
  );
  await mkdir(join(root, ".github", "workflows"), { recursive: true });
  const varlock = await usesVarlock(root);
  await writeFile(join(root, ".github", "workflows", "ci.yml"), generatedCiWorkflow(varlock), "utf8");

  const textFiles = (await listFiles(root)).filter(isTextFile);
  const transformedSourceFiles: string[] = [];
  for (const path of textFiles) {
    const changed = await replaceInFile(path, (content) => content.replaceAll("@tsu-stack", input.scope));
    if (changed && FORMATTABLE_SOURCE_EXTENSIONS.has(extname(path)) && !path.endsWith("routeTree.gen.ts")) {
      transformedSourceFiles.push(path);
    }
  }

  const packagePath = join(root, "package.json");
  const packageJsonResult = PACKAGE_MANIFEST_SCHEMA.safeParse(JSON.parse(await readFile(packagePath, "utf8")));
  if (!packageJsonResult.success) {
    throw new Error("The generated template has an invalid package.json.");
  }
  const packageJson = packageJsonResult.data;
  const rootPackageJsonResult = z
    .object({
      name: z.string().optional(),
      scripts: z.record(z.string(), z.string()).optional()
    })
    .catchall(z.json())
    .safeParse(packageJson);
  if (!rootPackageJsonResult.success) {
    throw new Error("The generated template has an invalid package.json.");
  }
  packageJson.name = input.projectName;
  const scripts = rootPackageJsonResult.data.scripts;
  delete scripts?.release;
  if (scripts) packageJson.scripts = scripts;
  await writeFile(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");

  await normalizePackageManifests(root);

  for (const dockerPath of [
    "docker-compose.yaml",
    "docker-compose.coolify.yaml",
    "packages/db/docker-compose.dev.yaml"
  ]) {
    await replaceInFile(join(root, dockerPath), (content) => content.replaceAll("tsu-stack", input.projectName));
  }

  const variant = VARIANTS[input.variant];
  if (variant.transformHook.workerName) {
    await replaceInFile(join(root, "apps", "web", "wrangler.jsonc"), (content) =>
      content.replace(/("name"\s*:\s*)"[^"]*"/u, `$1${JSON.stringify(input.projectName)}`)
    );
  }
  if (variant.transformHook.d1Database) {
    await replaceInFile(join(root, "apps", "web", "wrangler.jsonc"), (content) =>
      content.replace(/("database_name"\s*:\s*)"[^"]*"/u, `$1${JSON.stringify(d1DatabaseName(input.projectName))}`)
    );
  }
  const examplePath = varlock ? join(root, ".env.local.example") : join(root, "packages", "env", ".env.example");
  await replaceInFile(examplePath, (content) => content.replaceAll('/tsu-stack"', `/${input.projectName}"`));
  // The display name is free text: use replacer functions so `$&`-style sequences stay literal and
  // escape it for the format of each file it lands in.
  const displayNameInJson = JSON.stringify(input.displayName).slice(1, -1);
  await replaceInFile(join(root, "AGENTS.md"), (content) =>
    content
      .replace(/^- (?:Scaffolding work: )?\[[^\]\r\n]+\]\(\.agents\/cli\.md\)\.?[ \t]*(?:\r?\n|$)/mu, "")
      .replace(/^# tsu-stack$/mu, () => `# ${input.displayName}`)
  );
  await replaceInFile(join(root, ".github", "CONTRIBUTING.md"), (content) =>
    content.replace(/^## Scaffolding CLI[ \t]*\r?\n[\s\S]*?(?=^#{1,2}[ \t]|(?![\s\S]))/mu, "")
  );
  const identityBlock = /^(export const projectIdentity: ProjectIdentity = )\{[\s\S]*?^\};/mu;
  let hasProjectIdentity = false;
  await replaceInFile(join(root, "apps", "web", "src", "config", "app.config.ts"), (content) => {
    hasProjectIdentity = identityBlock.test(content);
    const name = JSON.stringify(input.displayName);
    return hasProjectIdentity
      ? content.replace(identityBlock, (_match, declaration: string) => `${declaration}{ name: ${name} };`)
      : content
          .replace(/longName: "[^"]*tsu!stack"/u, () => `longName: ${name}`)
          .replace(/shortName: "tsu!stack"/u, () => `shortName: ${name}`);
  });
  await replaceInFile(join(root, "packages", "i18n", "messages", "en.json"), (content) =>
    content.replaceAll("tsu-stack", () => displayNameInJson)
  );
  await replaceInFile(join(root, "packages", "i18n", "messages", "de.json"), (content) =>
    content.replaceAll("tsu-stack", () => displayNameInJson)
  );
  await replaceInFile(
    join(root, "packages", "i18n", "src", "tanstack-start", "lib", "validate-navigate-to.ts"),
    (content) => content.replaceAll("http://tsu-stack.local", `http://${input.projectName}.local`)
  );
  await replaceInFile(join(root, ".github", "README.md"), (content) => {
    if (hasProjectIdentity) {
      const start = content.indexOf("## Table of contents");
      if (start === -1) return content;
      const header = `<h1>${escapeHtml(input.displayName)}</h1>\n\nGenerated from [tsu!stack](https://github.com/${SOURCE_REPOSITORY}).\n\n`;
      return header + content.slice(start);
    }
    return content
      .replace(">tsu!stack</a>", () => `>${escapeHtml(input.displayName)}</a>`)
      .replace('alt="tsu!stack Logo"', () => `alt="${escapeHtml(input.displayName)} Logo"`);
  });

  if (!varlock && variant.transformHook.mergedLocalServer) {
    await replaceInFile(join(root, "packages", "env", ".env.example"), (content) =>
      content.replace(
        'VITE_SERVER_URL="http://localhost:5000/server"',
        'VITE_SERVER_URL="http://localhost:3000/web/server"'
      )
    );
  }

  await formatTransformedSources(root, transformedSourceFiles, input.scope);

  const remainingScopeReferences: string[] = [];
  for (const path of (await listFiles(root)).filter(isTextFile)) {
    if ((await readFile(path, "utf8")).includes("@tsu-stack")) {
      remainingScopeReferences.push(relative(root, path));
    }
  }
  if (remainingScopeReferences.length > 0) {
    throw new Error(
      `Template transformation left old workspace scope references in: ${remainingScopeReferences.join(", ")}`
    );
  }

  const reproducibleCommand = buildReproducibleCommand(input, template, cliVersion);
  const metadata = {
    $schema: "https://raw.githubusercontent.com/tsu-moe/tsu-stack/main/tools/create-tsu-stack/schema.json",
    cliVersion,
    displayName: input.displayName,
    projectName: input.projectName,
    reproducibleCommand,
    scope: input.scope,
    source: {
      branch: template.branch,
      commit: template.commit,
      repository: SOURCE_REPOSITORY,
      requestedRef: template.requestedRef
    },
    variant: input.variant
  };
  await writeFile(join(root, ".tsu-stack.jsonc"), `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
}
