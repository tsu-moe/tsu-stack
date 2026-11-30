import { basename, isAbsolute, posix, relative, resolve } from "node:path";

import { definePlugin, defineRule } from "vite-plus/lint/plugins";

export type FolderSuffix = { pattern: string; suffixes: readonly string[] };
type Options = { root?: string; folders?: readonly FolderSuffix[] };

export const defaultFolderSuffixes = [
  { pattern: "**/__tests__/**", suffixes: [".test.ts"] },
  { pattern: "**/__e2e__/**", suffixes: [".spec.ts"] },
  { pattern: "**/types/**", suffixes: [".type.ts"] },
  { pattern: "**/hooks/**", suffixes: [".hook.ts"] },
  { pattern: "**/utils/**", suffixes: [".util.ts"] },
  { pattern: "**/stores/**", suffixes: [".store.ts"] },
  { pattern: "**/config/**", suffixes: [".config.ts", ".config.tsx"] },
  { pattern: "**/constants/**", suffixes: [".constant.ts"] },
  { pattern: "**/api/**", suffixes: [".query.ts", ".mutation.ts"] },
  { pattern: "**/libs/**", suffixes: [".lib.ts"] }
] as const satisfies readonly FolderSuffix[];

const sourceExtension = /\.[cm]?[jt]sx?$/;

const filenameRule = defineRule({
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        additionalProperties: false,
        properties: {
          root: { type: "string" },
          folders: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["pattern", "suffixes"],
              properties: {
                pattern: { type: "string", minLength: 1 },
                suffixes: { type: "array", minItems: 1, items: { type: "string", pattern: "^\\." } }
              }
            }
          }
        }
      }
    ],
    messages: {
      wrongSuffix:
        "{{file}} matches {{pattern}}, which requires {{suffixes}}. If it belongs in this folder, rename it to {{suggestion}} and update its imports and exports. If its responsibility belongs in another folder, move it to that folder and use its suffix."
    }
  },
  create(context) {
    const file = basename(context.filename);
    if (file === "index.ts" || !sourceExtension.test(file)) return {};

    const options = context.options[0] as Options | undefined;
    const root = resolve(context.cwd, options?.root ?? ".");
    const path = relative(root, context.filename).replaceAll("\\", "/");
    if (path === ".." || path.startsWith("../") || isAbsolute(path)) return {};

    const folder = (options?.folders ?? defaultFolderSuffixes).find(({ pattern }) => posix.matchesGlob(path, pattern));
    if (!folder || folder.suffixes.some((suffix) => file.length > suffix.length && file.endsWith(suffix))) return {};

    const stem = file
      .replace(sourceExtension, "")
      .replace(
        /\.(?:types?|hooks?|utils?|stores?|config|constants?|query|mutation|libs?|schema|relations?|test|spec)$/,
        ""
      );
    const suggestion =
      folder.suffixes.find((suffix) => suffix.endsWith(".tsx") && file.endsWith(".tsx")) ?? folder.suffixes[0];
    return {
      Program(node) {
        context.report({
          node,
          messageId: "wrongSuffix",
          data: {
            file: path,
            pattern: folder.pattern,
            suffixes: folder.suffixes.join(" or "),
            suggestion: stem + suggestion
          }
        });
      }
    };
  }
});

export default definePlugin({
  meta: { name: "enforce-folder-suffixes" },
  rules: { filename: filenameRule }
});
