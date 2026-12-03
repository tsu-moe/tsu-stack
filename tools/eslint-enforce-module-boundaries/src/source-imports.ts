import { parseSync, visitorKeys, type Node } from "oxc-parser";

type ImportUse = { specifier: string; names: string[] | null };
type ForwardedExport = { specifier: string; name: string | null };

export function readModule(file: string, source: string) {
  const parsed = parseSync(file, source);
  const { staticImports, staticExports } = parsed.module;
  const imports: ImportUse[] = [];
  const forwarded = new Map<string, ForwardedExport>();
  const stars: string[] = [];
  const namespaces = new Map<string, ImportUse>();
  const bindings = new Set<Node>();
  const identifiers: { node: Extract<Node, { type: "Identifier" }>; parent: Node | undefined }[] = [];
  let incomplete = parsed.errors.length > 0;

  for (const statement of staticImports) {
    const specifier = statement.moduleRequest.value;
    if (statement.entries.length === 0) imports.push({ specifier, names: null });
    for (const entry of statement.entries) {
      if (entry.importName.kind === "NamespaceObject") {
        const use = { specifier, names: [] };
        namespaces.set(entry.localName.value, use);
        imports.push(use);
      } else {
        imports.push({ specifier, names: [entry.importName.name ?? "default"] });
      }
    }
  }

  const exported = new Set<string>();
  for (const statement of staticExports) {
    for (const entry of statement.entries) {
      const specifier = entry.moduleRequest?.value;
      const name = entry.exportName.name ?? (entry.exportName.kind === "Default" ? "default" : null);
      if (name) {
        exported.add(name);
        if (specifier) forwarded.set(name, { specifier, name: entry.importName.name });
      } else if (specifier && entry.importName.kind === "AllButDefault") {
        stars.push(specifier);
      }
    }
  }

  function walk(node: Node, parent?: Node, grandparent?: Node) {
    if (node.type === "Identifier") identifiers.push({ node, parent });
    if (node.type === "ImportNamespaceSpecifier") bindings.add(node.local);
    if (node.type === "TSImportType" && typeof node.source.value === "string") {
      let qualifier = node.qualifier;
      while (qualifier?.type === "TSQualifiedName") qualifier = qualifier.left;
      imports.push({
        specifier: node.source.value,
        names: qualifier ? [qualifier.name] : null
      });
    }

    if (node.type === "ImportExpression") {
      if (node.source.type === "Literal" && typeof node.source.value === "string") {
        const expression = parent?.type === "AwaitExpression" ? parent : node;
        const consumer = expression === node ? parent : grandparent;
        const use: ImportUse = { specifier: node.source.value, names: null };
        if (consumer?.type === "MemberExpression" && consumer.object === expression) {
          const name = memberName(consumer);
          if (name) use.names = [name];
        }
        if (consumer?.type === "VariableDeclarator" && consumer.init === expression) {
          if (consumer.id.type === "Identifier" && expression.type === "AwaitExpression") {
            use.names = [];
            bindings.add(consumer.id);
            if (namespaces.has(consumer.id.name)) use.names = null;
            else namespaces.set(consumer.id.name, use);
          }
          if (consumer.id.type === "ObjectPattern" && expression.type === "AwaitExpression") {
            const names = consumer.id.properties.map((property) => {
              if (property.type !== "Property") return undefined;
              if (!property.computed && property.key.type === "Identifier") return property.key.name;
              if (property.key.type === "Literal" && typeof property.key.value === "string") return property.key.value;
            });
            if (names.every((name) => name !== undefined)) use.names = names;
          }
        }
        imports.push(use);
      } else {
        incomplete = true;
      }
    }

    const fields = node as unknown as Record<string, Node | Node[] | null>;
    for (const key of visitorKeys[node.type] ?? []) {
      const child = fields[key];
      if (Array.isArray(child)) {
        for (const item of child) {
          if (item) walk(item, node, parent);
        }
      } else if (child) {
        walk(child, node, parent);
      }
    }
  }

  walk(parsed.program);
  for (const { node, parent } of identifiers) {
    const use = namespaces.get(node.name);
    if (!use?.names || bindings.has(node)) continue;
    if (parent?.type === "MemberExpression" && parent.object === node) {
      const name = memberName(parent);
      if (name) {
        use.names.push(name);
        continue;
      }
    }
    // An escaped or shadowed namespace can refer to any export.
    use.names = null;
  }

  return { imports, forwarded, stars, exported, incomplete };
}

function memberName(node: Extract<Node, { type: "MemberExpression" }>) {
  if (!node.computed && node.property.type === "Identifier") return node.property.name;
  if (node.property.type === "Literal" && typeof node.property.value === "string") return node.property.value;
}
