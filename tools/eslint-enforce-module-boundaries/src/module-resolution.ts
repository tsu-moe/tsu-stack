import { isAbsolute, relative, sep } from "node:path";

import { ResolverFactory } from "oxc-resolver";

export const sourceExtension = /\.[cm]?[jt]sx?$/;

export function within(root: string, file: string) {
  const path = relative(root, file);
  return path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path);
}

export function displayPath(root: string, file: string) {
  return relative(root, file).replaceAll("\\", "/");
}

export function moduleResolver() {
  return new ResolverFactory({
    tsconfig: "auto",
    conditionNames: ["import", "node", "default"],
    extensions: [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json"],
    extensionAlias: { ".js": [".ts", ".tsx", ".js"], ".mjs": [".mts", ".mjs"], ".cjs": [".cts", ".cjs"] }
  });
}
