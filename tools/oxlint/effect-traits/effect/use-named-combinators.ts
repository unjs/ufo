import type { CreateRule, ESTree } from "vite-plus/lint/plugins";

import { isCallOf, memberName, objectName, propertyKey } from "../source.ts";

type Node = ESTree.Node;

const casesOf = (call: ESTree.CallExpression): ESTree.ObjectExpression | undefined => {
  const last = call.arguments.at(-1);
  return last?.type === "ObjectExpression" ? last : undefined;
};

const caseValue = (cases: ESTree.ObjectExpression, name: string): Node | undefined => {
  const found = cases.properties.find((property) => propertyKey(property) === name);
  return found?.type === "Property" ? found.value : undefined;
};

const returned = (node: Node | undefined): Node | undefined => {
  if (node?.type !== "ArrowFunctionExpression") return undefined;
  if (node.body.type !== "BlockStatement") return node.body;
  const only = node.body.body.length === 1 ? node.body.body[0] : undefined;
  return only?.type === "ReturnStatement" ? (only.argument ?? undefined) : undefined;
};

const isEmptyArray = (node: Node | undefined) =>
  node?.type === "ArrayExpression" && node.elements.length === 0;

const isSingletonArray = (node: Node | undefined) =>
  node?.type === "ArrayExpression" &&
  node.elements.length === 1 &&
  node.elements[0]?.type !== "SpreadElement";

const nothingOf = (node: Node | undefined): "null" | "undefined" | undefined => {
  if (node?.type === "Literal" && node.value === null && node.raw === "null") return "null";
  if (node?.type === "Identifier" && node.name === "undefined") return "undefined";
  return undefined;
};

const isEffectCall = (node: Node | undefined, name: string) => isCallOf(node, "Effect", name);

const isSucceedReference = (node: Node | undefined) =>
  node?.type === "MemberExpression" &&
  objectName(node) === "Effect" &&
  memberName(node) === "succeed";

const isSucceed = (node: Node | undefined) =>
  isSucceedReference(node) || isEffectCall(returned(node), "succeed");

const isFromEntriesOfEntries = (call: ESTree.CallExpression) => {
  if (!isCallOf(call, "Object", "fromEntries")) return false;
  let inner: Node | undefined = call.arguments[0];
  while (inner?.type === "CallExpression") {
    if (isCallOf(inner, "Object", "entries")) return true;
    inner = inner.callee.type === "MemberExpression" ? inner.callee.object : undefined;
  }
  return false;
};

const rule: CreateRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Call the combinator Effect exports instead of rebuilding it with a match (use-named-combinators).",
      url: "https://github.com/devinjameson/effect-traits/blob/main/oxlint/effect/use-named-combinators.md",
    },
  },
  create: (context) => {
    const report = (node: Node, instead: string) =>
      context.report({
        node,
        message: `This rebuilds ${instead}; call it instead (use-named-combinators).`,
      });
    return {
      CallExpression: (node) => {
        if (isFromEntriesOfEntries(node)) {
          report(node, "a `Record` function (`Record.map`, `Record.filter`, `Record.remove`)");
          return;
        }
        const cases = casesOf(node);
        if (cases === undefined) return;
        if (
          isCallOf(node, "Effect", "matchEffect") &&
          cases.properties.length === 2 &&
          isSucceedReference(caseValue(cases, "onSuccess")) &&
          caseValue(cases, "onFailure") !== undefined
        ) {
          report(node, "`Effect.catch`");
          return;
        }
        if (isCallOf(node, "Option", "match")) {
          const onNone = returned(caseValue(cases, "onNone"));
          const onSome = returned(caseValue(cases, "onSome"));
          if (isEmptyArray(onNone) && isSingletonArray(onSome)) {
            report(node, "`Option.toArray` (after `Option.map` when the element is computed)");
            return;
          }
          const nothing = nothingOf(onNone);
          if (nothing !== undefined && caseValue(cases, "onSome") !== undefined) {
            const getter = nothing === "null" ? "Option.getOrNull" : "Option.getOrUndefined";
            report(node, `\`${getter}\` (after \`Option.map\` when the value is computed)`);
          }
          return;
        }
        if (isCallOf(node, "Result", "match")) {
          const onFailure = returned(caseValue(cases, "onFailure"));
          if (isEffectCall(onFailure, "fail") && isSucceed(caseValue(cases, "onSuccess"))) {
            report(
              node,
              "`Effect.fromResult` (after `Result.mapError` when the failure is changed)"
            );
          }
        }
      },
    };
  },
};

export default rule;
