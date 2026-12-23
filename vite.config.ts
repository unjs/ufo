import { effectNative, recommended } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "vite-plus";
import { configDefaults } from "vite-plus/test/config";

import { base } from "./tools/oxlint/base";

export default defineConfig({
  staged: {
    "*": () => "vp run test",
  },
  fmt: {
    arrowParens: "always",
    bracketSameLine: false,
    bracketSpacing: true,
    endOfLine: "lf",
    ignorePatterns: [
      ".agents/traits/**",
      "CHANGELOG.md",
      "tools/oxlint/anti-slop/**",
      "tools/oxlint/landmines/**",
    ],
    printWidth: 100,
    proseWrap: "never",
    quoteProps: "as-needed",
    semi: true,
    singleQuote: false,
    sortImports: {
      ignoreCase: true,
      newlinesBetween: true,
      order: "asc",
    },
    sortPackageJson: true,
    tabWidth: 2,
    trailingComma: "es5",
    useTabs: false,
  },
  lint: {
    extends: [base, recommended, effectNative],
    env: {
      builtin: true,
      es2026: true,
      node: true,
    },
    ignorePatterns: [
      ".agents/traits/**",
      "tools/oxlint/anti-slop/**",
      "tools/oxlint/effect-traits/**",
      "tools/oxlint/landmines/**",
    ],
    jsPlugins: [
      "./tools/oxlint/oxlint-plugin-effect-tests.ts",
      "./tools/oxlint/oxlint-plugin-no-comments.ts",
      {
        name: "anti-slop",
        specifier: "./tools/oxlint/anti-slop/index.ts",
      },
      {
        name: "anti-slop-effect",
        specifier: "./tools/oxlint/anti-slop/effect/index.ts",
      },
      {
        name: "effect",
        specifier: "./tools/oxlint/effect-traits/effect.ts",
      },
      {
        name: "landmines",
        specifier: "./tools/oxlint/landmines/index.ts",
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      {
        // `{}` is the exact type of an empty query or of a template without parameters.
        files: ["src/_types.ts", "**/*.test-d.ts"],
        rules: {
          "typescript/no-generated-empty-object-type": "off",
        },
      },
      {
        // A type test also asserts with `@ts-expect-error`.
        files: ["**/*.test-d.ts"],
        rules: {
          "vitest/expect-expect": "off",
        },
      },
      {
        // ADR 12: the package has one entry, which re-exports flat names.
        files: ["src/index.ts"],
        rules: {
          "oxc/no-barrel-file": "off",
        },
      },
    ],
    rules: {
      "anti-slop-effect/no-manual-effect-error-tag": "error",
      "anti-slop-effect/no-manual-tag-comparison": "error",
      "anti-slop-effect/no-manual-tagged-construction": "error",
      "anti-slop-effect/no-service-constructor-imports": "error",
      "anti-slop-effect/prefer-effect-match": "error",
      "anti-slop-effect/no-manual-tagged-type": "error",
      "anti-slop-effect/prefer-tagged-error-handling": "error",
      "anti-slop-effect/require-operation-span": "error",
      "anti-slop-effect/require-cause-when-narrowing": "error",
      "anti-slop/max-ternary-depth": "error",
      "anti-slop/no-array-filter-map": "error",
      "anti-slop/no-chained-type-assertions": "error",
      "anti-slop/no-conditional-empty-object-spread": "error",
      "anti-slop/no-known-value-widening": "error",
      "anti-slop/no-module-mocking": "error",
      "anti-slop/no-object-parameters": "error",
      "anti-slop/no-reduce-accumulator-copy": "error",
      "anti-slop/no-reflect-apply": "error",
      "anti-slop/no-reflect-get": "error",
      "anti-slop/no-runtime-typeof": "error",
      "anti-slop/no-shape-in-symbol-names": "error",
      "anti-slop/no-unknown-parameters": "error",
      "anti-slop/no-unknown-returns": "error",
      "anti-slop/no-unknown-type-aliases": "error",
      "anti-slop/no-unsafe-dictionary-type": "error",
      "anti-slop/no-widen-then-assert": "error",
      "anti-slop/require-readable-spacing": "error",
      "anti-slop/require-safety-comment-for-type-assertion": "error",
      "effect-tests/no-manual-effect-runtime-in-tests": "error",
      "effect/dispatch-unions-exhaustively": "error",
      "effect/keep-effect-import-names": "error",
      "effect/prefer-effect-array-helpers": "error",
      "effect/separate-yields-from-the-return": "error",
      "effect/use-named-combinators": "error",
      "effecttsgo/prefer-effect-array": "off",
      "effecttsgo/prefer-effect-string": "off",
      "landmines/no-conditional-expect": "error",
      "landmines/no-fixed-sleep": "warn",
      "landmines/no-flake-masking": "warn",
      "landmines/no-flake-masking-timeout": ["warn", { check: "timeout" }],
      "landmines/no-silent-catch": "error",
      "landmines/no-test-doubles": "warn",
      "landmines/no-unsignaled-poll": "warn",
      "no-comments/directive-reason": "error",
    },
  },
  pack: {
    attw: { level: "error", profile: "esm-only" },
    exports: true,
    failOnWarn: "ci-only",
    platform: "neutral",
    publint: { strict: true },
    target: "esnext",
  },
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      reporter: ["text"],
      thresholds: {
        branches: 95,
        functions: 95,
        lines: 95,
        statements: 95,
      },
    },
    exclude: [...configDefaults.exclude, "tools/**"],
    sequence: { shuffle: true },
    typecheck: { enabled: true },
  },
});
