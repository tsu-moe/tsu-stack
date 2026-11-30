import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

import { defineRule } from "vite-plus/lint/plugins";

import { displayPath, moduleResolver, sourceExtension, within } from "./module-resolution.ts";
import { readModule } from "./source-imports.ts";

type Options = { src: string; segments?: readonly string[]; infrastructure?: readonly string[] };
type Owner = { id: string; layer: number; route?: "leaf" | "layout" };
type Candidate = { owner: Owner; segment: string };
type Use = { owner: Owner; file: string };

const layers = ["shared", "entities", "features", "widgets", "pages"];
const defaultSegments = [
  "api",
  "assets",
  "config",
  "constants",
  "content",
  "hooks",
  "lib",
  "libs",
  "model",
  "providers",
  "stores",
  "styles",
  "types",
  "ui",
  "utils"
];
const appOwner: Owner = { id: "app bootstrap", layer: layers.length + 1 };

function ownerOf(path: string): Owner {
  const [layer, slice] = path.split("/");
  if (layer === "routes") {
    return {
      id: path,
      layer: layers.length,
      route: basename(path).startsWith("route.") ? "layout" : "leaf"
    };
  }
  if (layer === "shared") return { id: "shared/" + slice, layer: 0 };
  const rank = layers.indexOf(layer);
  if (rank > 0 && slice) return { id: layer + "/" + slice, layer: rank };
  return appOwner;
}

function* sourceFiles(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (
      entry.isDirectory() &&
      !entry.name.startsWith(".") &&
      !["__tests__", "__e2e__", "node_modules"].includes(entry.name)
    ) {
      yield* sourceFiles(file);
    }
    if (entry.isFile() && sourceExtension.test(file) && !/\.(?:gen(?:erated)?|test|spec|d)\.[cm]?[jt]sx?$/.test(file)) {
      yield file;
    }
  }
}

function candidateFor(path: string, options: Options): Candidate | undefined {
  const file = basename(path);
  if (/^index\.[cm]?[jt]sx?$/.test(file) || options.infrastructure?.includes(path)) return;
  const owner = ownerOf(path);
  const parts = path.split("/");
  const segment = parts[owner.layer === 0 ? 1 : 2];
  if (owner.route || owner === appOwner || segment === file) return;
  if ((options.segments ?? defaultSegments).includes(segment)) return { owner, segment };
}

function buildGraph(root: string) {
  const resolver = moduleResolver();
  const modules = new Map([...sourceFiles(root)].map((file) => [file, readModule(file, readFileSync(file, "utf8"))]));
  const uses = new Map<string, Map<string, Use>>();
  const uncertain = new Set<string>();
  let incomplete = [...modules.values()].some((module) => module.incomplete);

  function resolveSource(file: string, specifier: string) {
    if (/[?#]/.test(specifier.slice(1)) || /\.(?:css|mdx?|svg|json|webp|png|woff2?)$/.test(specifier)) return;
    const target = resolver.resolveFileSync(file, specifier).path;
    if (target && within(root, target) && modules.has(target)) return target;
    if (!target && (specifier.startsWith(".") || specifier.startsWith("@/") || specifier.startsWith("#"))) {
      incomplete = true;
    }
  }

  // Follow public forwards by export name. An opaque namespace makes its possible targets uncertain.
  function targets(file: string, name: string | null, seen = new Set<string>()): string[] {
    const key = JSON.stringify([file, name]);
    if (seen.has(key)) return [];
    seen.add(key);

    const module = modules.get(file);
    if (!module) return [];
    const follow = (specifier: string, imported: string | null) => {
      const target = resolveSource(file, specifier);
      return target ? targets(target, imported, seen) : [];
    };

    if (name === null) {
      return [
        file,
        ...[...module.forwarded.values()].flatMap((entry) => follow(entry.specifier, entry.name)),
        ...module.stars.flatMap((specifier) => follow(specifier, null))
      ];
    }

    const entry = module.forwarded.get(name);
    if (entry) return follow(entry.specifier, entry.name);
    if (module.exported.has(name)) return [file];
    if (name === "default") return [];
    return module.stars.flatMap((specifier) => follow(specifier, name));
  }

  for (const [file, module] of modules) {
    const path = displayPath(root, file);
    let owner = ownerOf(path);
    if (owner.route && !path.startsWith("routes/__root.")) {
      const pages = new Set(
        module.imports.flatMap(({ specifier }) => {
          const target = resolveSource(file, specifier);
          const page = target && ownerOf(displayPath(root, target));
          return page && page.layer === layers.indexOf("pages") ? [page.id] : [];
        })
      );
      if (pages.size === 1) owner = { id: [...pages][0], layer: layers.indexOf("pages") };
    }
    if (path.startsWith("routes/__root.")) owner = appOwner;

    const forwarded = [
      ...[...module.forwarded.values()].map(({ specifier, name }) => {
        return { specifier, names: name ? [name] : null };
      }),
      ...module.stars.map((specifier) => {
        return { specifier, names: null };
      })
    ].filter(({ specifier }) => {
      const target = resolveSource(file, specifier);
      return target && ownerOf(displayPath(root, target)).id !== owner.id;
    });
    for (const reference of [...module.imports, ...forwarded]) {
      const target = resolveSource(file, reference.specifier);
      if (!target) continue;
      const imported = ownerOf(displayPath(root, target));
      if (owner.id !== imported.id && imported.layer >= owner.layer && imported.layer !== 0) continue;
      if (
        owner.id !== imported.id &&
        imported.layer > 0 &&
        imported.layer < layers.length &&
        !basename(target).startsWith("index.")
      ) {
        continue;
      }

      if (!reference.names?.length) {
        for (const possible of targets(target, null)) uncertain.add(possible);
        continue;
      }
      for (const name of reference.names) {
        const traced = [...new Set(targets(target, name))];
        if (traced.length !== 1) {
          for (const possible of traced.length > 0 ? traced : targets(target, null)) uncertain.add(possible);
          continue;
        }
        const [resolved] = traced;
        let owners = uses.get(resolved);
        if (!owners) {
          owners = new Map();
          uses.set(resolved, owners);
        }
        owners.set(owner.id, { owner, file: path });
      }
    }
  }

  return { uses, uncertain, incomplete };
}

const graphs = new Map<string, ReturnType<typeof buildGraph>>();

export const placementRule = defineRule({
  meta: {
    type: "suggestion",
    schema: [
      {
        type: "object",
        required: ["src"],
        additionalProperties: false,
        properties: {
          src: { type: "string" },
          segments: { type: "array", items: { type: "string" } },
          infrastructure: { type: "array", items: { type: "string" } }
        }
      }
    ],
    messages: {
      closerOwner:
        "{{file}} has one evidenced owner, {{owner}}, via {{importer}}. Keep this responsibility with {{destination}}. Move the module and any private dependencies that belong with it, update the owner's public index if needed, then rerun lint. If framework or dynamic usage makes it app-wide, verify that usage before moving it."
    }
  },
  create(context) {
    const options = context.options[0] as unknown as Options | undefined;
    if (!options) return {};
    const root = resolve(context.cwd, options.src);
    const file = context.physicalFilename;
    if (!within(root, file)) return {};
    const path = displayPath(root, file);
    const candidate = candidateFor(path, options);
    if (!candidate || candidate.owner.layer >= layers.indexOf("pages")) return {};

    let graph = graphs.get(root);
    if (!graph) {
      graph = buildGraph(root);
      graphs.set(root, graph);
    }
    const uses = graph.uses.get(file);
    if (graph.incomplete || graph.uncertain.has(file) || uses?.size !== 1) return {};
    const [{ owner, file: importer }] = uses.values();
    if (owner.layer <= candidate.owner.layer || owner === appOwner || owner.route === "layout") return {};
    const destination = owner.route
      ? `the page slice for ${owner.id} (its ${candidate.segment}/ bucket)`
      : `${owner.id}/${candidate.segment}/`;

    return {
      Program(node) {
        context.report({
          node,
          messageId: "closerOwner",
          data: { file: path, owner: owner.id, importer, destination }
        });
      }
    };
  }
});
