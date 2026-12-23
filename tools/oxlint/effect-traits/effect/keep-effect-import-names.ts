import type { Context, CreateRule, ESTree, Scope } from "vite-plus/lint/plugins";

// Effect's modules whose names are also a JavaScript global or a TypeScript global type.
const sharedNames = new Set([
  "Array",
  "BigInt",
  "Boolean",
  "Function",
  "Iterable",
  "Number",
  "Record",
  "RegExp",
  "Request",
  "String",
  "Symbol",
]);

const typeOnlyNames = new Set(["Iterable", "Record"]);

const isEffectModule = (source: string) => /^effect(\/|$)/.test(source);

const moduleOf = (source: string) => source.split("/").at(-1) ?? source;

const expressionWrappers = new Set([
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
  "TSInstantiationExpression",
]);

const isInTypePosition = (node: ESTree.Node): boolean => {
  const parent = node.parent;
  if (parent === null || parent === undefined) return false;
  if (expressionWrappers.has(parent.type)) return false;
  return parent.type.startsWith("TS");
};

const isPropertyName = (node: ESTree.Node) => {
  const parent = node.parent;
  if (parent?.type === "MemberExpression") return parent.property === node && !parent.computed;
  if (
    parent?.type === "Property" ||
    parent?.type === "MethodDefinition" ||
    parent?.type === "PropertyDefinition"
  ) {
    return parent.key === node && !parent.computed;
  }
  return false;
};

const isDeclaredInScope = (context: Context, node: ESTree.Node, name: string) => {
  for (
    let scope: Scope | null = context.sourceCode.getScope(node);
    scope !== null;
    scope = scope.upper
  ) {
    const variable = scope.set.get(name);
    if (variable !== undefined && variable.defs.length > 0) return true;
  }
  return false;
};

const importedName = (specifier: ESTree.ImportSpecifier) =>
  specifier.imported.type === "Identifier"
    ? specifier.imported.name
    : `${specifier.imported.value}`;

const rule: CreateRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Keep Effect's module names unaliased and write the native counterparts as `globalThis.X` (keep-effect-import-names).",
      url: "https://github.com/devinjameson/effect-traits/blob/main/oxlint/effect/keep-effect-import-names.md",
    },
  },
  create: (context) => {
    const importedFromEffect = new Set<string>();
    return {
      Program: (program) => {
        for (const statement of program.body) {
          if (statement.type !== "ImportDeclaration" || !isEffectModule(statement.source.value))
            continue;
          for (const specifier of statement.specifiers) {
            if (specifier.type === "ImportSpecifier")
              importedFromEffect.add(importedName(specifier));
            else if (specifier.type === "ImportNamespaceSpecifier")
              importedFromEffect.add(moduleOf(statement.source.value));
          }
        }
      },
      ImportDeclaration: (node) => {
        const source = node.source.value;
        if (!isEffectModule(source)) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier") {
            const name = importedName(specifier);
            if (sharedNames.has(name) && specifier.local.name !== name) {
              context.report({
                node: specifier,
                message: `Import \`${name}\` from Effect as \`${name}\`, not \`${specifier.local.name}\` (keep-effect-import-names).`,
              });
            }
          } else if (specifier.type === "ImportNamespaceSpecifier") {
            const name = moduleOf(source);
            if (sharedNames.has(name) && specifier.local.name !== name) {
              context.report({
                node: specifier,
                message: `Import "${source}" as \`${name}\`, not \`${specifier.local.name}\` (keep-effect-import-names).`,
              });
            }
          }
        }
      },
      Identifier: (node) => {
        if (!importedFromEffect.has(node.name) || typeOnlyNames.has(node.name)) return;
        if (isInTypePosition(node) || isPropertyName(node)) return;
        if (
          node.parent?.type === "ImportSpecifier" ||
          node.parent?.type === "ImportNamespaceSpecifier"
        )
          return;
        if (isDeclaredInScope(context, node, node.name)) return;
        context.report({
          node,
          message: `This file imports Effect's \`${node.name}\`, so write the native one as \`globalThis.${node.name}\` (keep-effect-import-names).`,
        });
      },
    };
  },
};

export default rule;
