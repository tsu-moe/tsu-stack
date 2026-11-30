import { fileURLToPath } from "node:url";

import { defineConfig } from "vite-plus";

import { getBaseFormatOptions } from "@tsu-stack/vite-plus/base-config.fmt";
import { folderSuffixLintOverrides } from "@tsu-stack/vite-plus/folder-suffixes.lint";
import { reactDoctorLintOverrides } from "@tsu-stack/vite-plus/react-doctor.lint";
import { tanstackStartFsdLint } from "@tsu-stack/vite-plus/tanstack-start-fsd.lint";

const loggingImportRestriction = { group: ["evlog", "evlog/**"], message: "Use @tsu-stack/logger." };

/**
 * Defines top-level Vite+ configurations for the different tools in its ecosystem.
 * @see {@link https://viteplus.dev/config}
 */
export default defineConfig({
  // Commit hooks - https://viteplus.dev/guide/commit-hooks
  staged: {
    "*": "vp run fix"
  },

  // Vitest - https://vitest.dev/config
  test: {
    include: ["{apps,packages,tools}/*/src/**/__tests__/*.test.ts"]
  },

  // Oxfmt - https://oxc.rs/docs/guide/usage/formatter/config.html
  fmt: {
    ...getBaseFormatOptions(),
    overrides: [
      {
        files: ["**/*.md"],
        options: {
          // Keep documentation examples unchanged when upgrading the formatter.
          embeddedLanguageFormatting: "off"
        }
      }
    ],
    ignorePatterns: [
      // Preserve upstream rule numbers in the Unslop skill.
      ".agents/skills/unslop/SKILL.md",
      "pnpm-lock.yaml",
      "package-lock.json",
      "yarn.lock",
      "bun.lock",
      "routeTree.gen.ts",
      ".tanstack-start/",
      ".tanstack/",
      "drizzle/",
      "migrations/",
      ".drizzle/",
      ".cache",
      "worker-configuration.d.ts",
      ".vercel",
      ".output",
      ".wrangler",
      ".netlify",
      "dist"
    ]
  },

  // Oxlint - https://oxc.rs/docs/guide/usage/linter/config
  lint: {
    // #region Shared lint config
    env: {
      browser: true,
      builtin: true,
      node: true
    },
    ignorePatterns: [
      "dist",
      ".wrangler",
      ".vercel",
      ".netlify",
      ".output",
      "build/",
      "worker-configuration.d.ts",
      "scripts/",
      "*.md"
    ],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "architecture", specifier: "./tools/eslint-plugin-architecture/src/index.ts" },
      { name: "enforce-folder-suffixes", specifier: "./tools/enforce-folder-suffixes/src/index.ts" },
      { name: "react-hooks-js", specifier: "eslint-plugin-react-hooks" },
      { name: "react-doctor", specifier: "oxlint-plugin-react-doctor" },
      /**
       * FIXME: Plugins with "/" in name have to be aliased for now
       * @see {@link https://github.com/oxc-project/oxc/issues/14557}
       */
      {
        name: "eslint-tanstack-router",
        specifier: "@tanstack/eslint-plugin-router"
      },
      {
        name: "eslint-tanstack-query",
        specifier: "@tanstack/eslint-plugin-query"
      }
    ],
    options: { typeAware: true, typeCheck: true },
    plugins: ["eslint", "react", "react-perf", "jsx-a11y", "typescript", "import", "promise", "jest", "unicorn"],
    // #endregion

    // #region App and package lint overrides
    overrides: [
      {
        files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
        ...tanstackStartFsdLint
      },
      {
        files: ["apps/web/src/routes/**", "apps/web/src/**/ui/**"],
        rules: {
          "eslint/no-restricted-imports": [
            "error",
            {
              patterns: [
                loggingImportRestriction,
                {
                  group: ["@tsu-stack/api/client/**", "@tsu-stack/auth/react"],
                  message: "Use the owning slice's API module."
                }
              ]
            }
          ]
        }
      },
      ...folderSuffixLintOverrides,
      ...reactDoctorLintOverrides,
      {
        files: ["packages/logger/**/*"],
        rules: {
          "eslint/no-restricted-imports": "off"
        }
      }
    ],
    // #endregion

    // #region Shared lint rules
    rules: {
      "architecture/package-public-api": [
        "error",
        {
          packages: [
            fileURLToPath(new URL("./packages/api/", import.meta.url)),
            fileURLToPath(new URL("./packages/auth/", import.meta.url)),
            fileURLToPath(new URL("./packages/core/", import.meta.url)),
            fileURLToPath(new URL("./packages/db/", import.meta.url)),
            fileURLToPath(new URL("./packages/env/", import.meta.url)),
            fileURLToPath(new URL("./packages/logger/", import.meta.url)),
            fileURLToPath(new URL("./packages/seo/", import.meta.url))
          ]
        }
      ],
      // Rules from the original `vp create` default ruleset
      "vite-plus/prefer-vite-plus-imports": "error",
      // Tanstack Router rules, ref: https://tanstack.com/router/latest/docs/eslint/eslint-plugin-router
      "eslint-tanstack-router/create-route-property-order": "error",
      // Tanstack Query rules, ref: https://tanstack.com/query/latest/docs/eslint/eslint-plugin-query
      "eslint-tanstack-query/exhaustive-deps": "error",
      "eslint-tanstack-query/no-rest-destructuring": "error",
      "eslint-tanstack-query/stable-query-client": "error",
      "eslint-tanstack-query/no-unstable-deps": "error",
      "eslint-tanstack-query/infinite-query-property-order": "error",
      "eslint-tanstack-query/no-void-query-fn": "warn",
      "eslint-tanstack-query/mutation-property-order": "error",
      "eslint-tanstack-query/prefer-query-options": "warn",

      // Recommended rules (from LintRulePreset.Recommended)
      // ref: https://github.com/TheAlexLichter/oxlint-react-compiler-rules/issues/1
      "react-hooks-js/rules-of-hooks": "error",
      "react-hooks-js/component-hook-factories": "error",
      "react-hooks-js/config": "error",
      "react-hooks-js/error-boundaries": "error",
      "react-hooks-js/gating": "error",
      "react-hooks-js/globals": "error",
      "react-hooks-js/immutability": "error",
      "react-hooks-js/incompatible-library": "error",
      "react-hooks-js/preserve-manual-memoization": "error",
      "react-hooks-js/purity": "error",
      "react-hooks-js/refs": "error",
      "react-hooks-js/set-state-in-effect": "warn",
      "react-hooks-js/set-state-in-render": "error",
      "react-hooks-js/static-components": "error",
      "react-hooks-js/unsupported-syntax": "error",
      "react-hooks-js/use-memo": "error",

      // Recommended-latest rules (from LintRulePreset.RecommendedLatest)
      "react-hooks-js/void-use-memo": "error",

      // Off rules (LintRulePreset.Off) - not enabled by default
      "react-hooks-js/capitalized-calls": "off",
      "react-hooks-js/fbt": "off",
      "react-hooks-js/hooks": "off",
      "react-hooks-js/invariant": "off",
      "react-hooks-js/memoized-effect-dependencies": "off",
      "react-hooks-js/no-deriving-state-in-effects": "off",
      "react-hooks-js/rule-suppression": "off",
      "react-hooks-js/syntax": "off",
      "react-hooks-js/todo": "off",

      // You can add more rules from: https://oxc.rs/docs/guide/usage/linter/rules.html?sort=fix&dir=asc&has_fix=true
      "eslint/arrow-body-style": ["error", "as-needed", { requireReturnForObjectLiteral: true }],
      "eslint/no-restricted-imports": ["error", { patterns: [loggingImportRestriction] }],
      "typescript/ban-ts-comment": "error",
      "typescript/consistent-indexed-object-style": ["error", "record"],
      "jest/consistent-test-it": ["error", { fn: "it" }],
      "typescript/consistent-type-definitions": ["error", "type"],
      "typescript/consistent-type-imports": ["error", { fixStyle: "inline-type-imports", prefer: "type-imports" }],
      "import/consistent-type-specifier-style": ["error", "prefer-inline"],
      "eslint/curly": ["error", "multi-line"],
      "unicorn/escape-case": "warn",
      "unicorn/explicit-length-check": "warn",
      "react/jsx-fragments": ["error", "syntax"],
      "react/jsx-props-no-spread-multi": "error",
      "jsx-a11y/no-aria-hidden-on-focusable": "error",
      "unicorn/no-array-reverse": "warn",
      "unicorn/no-array-sort": "warn",
      "eslint/no-console": ["warn", { allow: ["debug"] }],
      "eslint/no-else-return": "error",
      "typescript/no-explicit-any": ["error", { fixToUnknown: true, ignoreRestArgs: true }],
      "typescript/no-restricted-types": [
        "error",
        {
          types: {
            "Record<string, unknown>": {
              message:
                "Parse at the earliest, nearest I/O boundary into a specific domain type with the owner's existing validator (otherwise Zod). Keep one-off schemas inline; extract only for reuse."
            },
            object: {
              message:
                "Parse at the earliest, nearest I/O boundary into a specific domain type with the owner's existing validator (otherwise Zod). Keep one-off schemas inline; extract only for reuse."
            }
          }
        }
      ],
      "promise/no-new-statics": "error",
      "jsx-a11y/no-redundant-roles": "error",
      "import/no-relative-parent-imports": "error",
      "eslint/no-var": "warn",
      "unicorn/prefer-array-flat-map": "error",
      "eslint/prefer-const": "warn",
      "typescript/prefer-nullish-coalescing": "error",
      "eslint/prefer-object-spread": "error",
      "eslint/prefer-spread": "warn",
      "unicorn/switch-case-braces": ["error", "avoid"],
      "typescript/switch-exhaustiveness-check": "error",
      "unicorn/throw-new-error": "error",
      "jest/valid-title": "error",
      "eslint/yoda": "warn"
    }
    // #endregion
  }
});
