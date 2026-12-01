import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";

import { defineRule, type ESTree } from "vite-plus/lint/plugins";

import { displayPath, moduleResolver, within } from "./module-resolution.ts";

type ExportTarget = string | null | readonly ExportTarget[] | { readonly [key: string]: ExportTarget };
type ExportMap = Readonly<Record<string, ExportTarget>>;
type Manifest = { name: string; exports?: ExportTarget };
type Package = { name: string; root: string; entries: ExportMap };
type Options = { packages: readonly string[] };

const registries = new Map<string, { packages: Package[]; resolver: ReturnType<typeof moduleResolver> }>();

function exportEntries(exports: ExportTarget | undefined): ExportMap {
  if (exports == null) return {};
  if (typeof exports === "object" && Object.keys(exports).some((key) => key.startsWith("."))) {
    return exports as ExportMap;
  }
  return { ".": exports };
}

function registry(roots: readonly string[]) {
  const key = JSON.stringify(roots);
  const cached = registries.get(key);
  if (cached) return cached;

  const packages = roots.map((directory) => {
    const root = realpathSync(directory);
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as Manifest;
    return { name: manifest.name, root, entries: exportEntries(manifest.exports) };
  });
  const value = { packages, resolver: moduleResolver() };
  registries.set(key, value);
  return value;
}

function findEntry(entries: ExportMap, subpath: string) {
  if (Object.hasOwn(entries, subpath)) return { target: entries[subpath], wildcard: "" };

  let best: { key: string; wildcard: string } | undefined;
  for (const key of Object.keys(entries)) {
    if (!key.includes("*")) continue;
    const [prefix, suffix] = key.split("*");
    if (!subpath.startsWith(prefix) || !subpath.endsWith(suffix) || subpath.length <= prefix.length + suffix.length) {
      continue;
    }
    if (
      best &&
      (best.key.indexOf("*") > prefix.length ||
        (best.key.indexOf("*") === prefix.length && best.key.length >= key.length))
    ) {
      continue;
    }
    best = { key, wildcard: subpath.slice(prefix.length, subpath.length - suffix.length) };
  }
  if (best) return { target: entries[best.key], wildcard: best.wildcard };
}

function exportTargets(target: ExportTarget): string[] {
  if (typeof target === "string") return [target];
  if (target === null) return [];
  return Object.values(target).flatMap(exportTargets);
}

function entryFiles(owner: Package, subpath: string) {
  const match = findEntry(owner.entries, subpath);
  if (!match) return [];

  const paths = exportTargets(match.target).map((target) => target.replaceAll("*", match.wildcard));
  if (paths.some((path) => !path.startsWith("./") || basename(path) !== "index.ts")) return [];
  const files = paths.map((path) => resolve(owner.root, path));
  if (files.some((file) => !within(owner.root, file) || !existsSync(file))) return [];
  const physicalFiles = files.map((file) => realpathSync(file));
  return physicalFiles.every((file) => within(owner.root, file)) ? physicalFiles : [];
}

function publicEntries(owner: Package) {
  const names = Object.keys(owner.entries)
    .filter((key) => !key.includes("*") && entryFiles(owner, key).length > 0)
    .map((key) => owner.name + key.slice(1));
  return names.length > 0 ? names.join(", ") : "the package's declared index.ts exports";
}

export const packageApiRule = defineRule({
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        required: ["packages"],
        additionalProperties: false,
        properties: { packages: { type: "array", items: { type: "string" }, uniqueItems: true } }
      }
    ],
    messages: {
      privateImport:
        "{{specifier}} bypasses the public API of {{owner}} ({{path}}). Import a named export from an index-backed package entry ({{entries}}). If this capability belongs in the public API, expose it deliberately from the appropriate index.ts and import that package entry."
    }
  },
  create(context) {
    const options = context.options[0] as unknown as Options | undefined;
    if (!options?.packages.length) return {};
    const { packages, resolver } = registry(options.packages.map((directory) => resolve(context.cwd, directory)));
    const file = context.physicalFilename;

    function check(node: ESTree.Node) {
      if (node.type !== "Literal" || typeof node.value !== "string") return;
      const specifier = node.value;
      const named = packages.find(({ name }) => specifier === name || specifier.startsWith(name + "/"));
      const resolved = resolver.resolveFileSync(file, specifier).path;
      const owner = (resolved ? packages.find(({ root }) => within(root, resolved)) : undefined) ?? named;
      if (!owner || within(owner.root, file)) return;

      if (named === owner) {
        const entries = entryFiles(owner, "." + specifier.slice(owner.name.length));
        if (entries.length > 0 && (!resolved || entries.some((entry) => relative(entry, resolved) === ""))) return;
      }

      context.report({
        node,
        messageId: "privateImport",
        data: {
          specifier,
          owner: owner.name,
          path: resolved ? displayPath(owner.root, resolved) : "no public index.ts for this entry",
          entries: publicEntries(owner)
        }
      });
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => {
        if (node.source) check(node.source);
      },
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportType: (node) => check(node.source),
      TSExternalModuleReference: (node) => check(node.expression)
    };
  }
});
