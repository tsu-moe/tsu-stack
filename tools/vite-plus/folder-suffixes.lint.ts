import { fileURLToPath } from "node:url";

import { type OxlintOverride } from "vite-plus/lint";

import { type FolderSuffix, defaultFolderSuffixes } from "@tsu-stack/enforce-folder-suffixes";

type FolderSuffixProfile = {
  directory: string;
  folders?: readonly FolderSuffix[];
};

const profiles: FolderSuffixProfile[] = [
  { directory: "apps/server" },
  {
    directory: "apps/web",
    folders: [...defaultFolderSuffixes, { pattern: "**/content/**", suffixes: [".md.ts", ".md", ".mdx"] }]
  },
  { directory: "packages/api" },
  { directory: "packages/auth" },
  { directory: "packages/core" },
  {
    directory: "packages/db",
    folders: [
      ...defaultFolderSuffixes,
      { pattern: "src/schema/relations/**", suffixes: [".relation.ts"] },
      { pattern: "src/schema/**", suffixes: [".schema.ts"] }
    ]
  },
  { directory: "packages/env" },
  { directory: "packages/logger" },
  { directory: "packages/seo" },
  { directory: "packages/ui", folders: [{ pattern: "**/utils/**", suffixes: [".util.ts"] }] }
];

export const folderSuffixLintOverrides = profiles.map(({ directory, folders }): OxlintOverride => {
  return {
    files: [`${directory}/**/*`],
    rules: {
      "enforce-folder-suffixes/filename": [
        "error",
        { root: fileURLToPath(new URL(`../../${directory}/`, import.meta.url)), folders }
      ]
    }
  };
});
