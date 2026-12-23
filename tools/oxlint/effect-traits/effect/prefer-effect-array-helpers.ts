import type { CreateRule, ESTree } from "vite-plus/lint/plugins";

import { memberName } from "../source.ts";

const isLength = (node: ESTree.Node) =>
  memberName(node) === "length" &&
  node.type === "MemberExpression" &&
  node.object.type !== "Literal" &&
  node.object.type !== "TemplateLiteral";

const isNumber = (node: ESTree.Node, value: number) =>
  node.type === "Literal" && node.value === value;

// The operators that turn `length <op> n` into "is empty" or "is non-empty", keyed by the side the length is on.
const lengthOnTheLeft: ReadonlyArray<readonly [string, number]> = [
  ["===", 0],
  ["==", 0],
  ["!==", 0],
  ["!=", 0],
  [">", 0],
  ["<=", 0],
  ["<", 1],
  [">=", 1],
];
const lengthOnTheRight: ReadonlyArray<readonly [string, number]> = [
  ["===", 0],
  ["==", 0],
  ["!==", 0],
  ["!=", 0],
  ["<", 0],
  [">=", 0],
  [">", 1],
  ["<=", 1],
];

const testsEmptiness = ({ left, operator, right }: ESTree.BinaryExpression) =>
  (isLength(left) && lengthOnTheLeft.some(([op, n]) => op === operator && isNumber(right, n))) ||
  (isLength(right) && lengthOnTheRight.some(([op, n]) => op === operator && isNumber(left, n)));

const rule: CreateRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Test an array's emptiness with `Array.isReadonlyArrayEmpty` or `Array.isReadonlyArrayNonEmpty` (prefer-effect-array-helpers).",
      url: "https://github.com/devinjameson/effect-traits/blob/main/oxlint/effect/prefer-effect-array-helpers.md",
    },
  },
  create: (context) => ({
    BinaryExpression: (node) => {
      if (!testsEmptiness(node)) return;
      context.report({
        node,
        message:
          "Test emptiness with `Array.isReadonlyArrayEmpty` or `Array.isReadonlyArrayNonEmpty`, or use `Array.match` when both cases produce a value (prefer-effect-array-helpers).",
      });
    },
  }),
};

export default rule;
