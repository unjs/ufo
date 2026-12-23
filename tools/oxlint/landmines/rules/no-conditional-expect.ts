import { defineRule } from "vite-plus/lint/plugins";
import type { ESTree } from "vite-plus/lint/plugins";

function callRoot(node: ESTree.Node) {
  let current = node;

  while (true) {
    if (current.type === "CallExpression") {
      current = current.callee;
    } else if (current.type === "MemberExpression") {
      current = current.object;
    } else if (current.type === "TaggedTemplateExpression") {
      current = current.tag;
    } else {
      return current.type === "Identifier" ? current.name : undefined;
    }
  }
}

function isTestCallback(node: ESTree.Node) {
  const call = node.parent;

  if (
    (node.type !== "ArrowFunctionExpression" &&
      node.type !== "FunctionExpression") ||
    call?.type !== "CallExpression" ||
    !call.arguments.includes(node)
  ) {
    return false;
  }

  const kind = callRoot(call.callee);

  return kind === "test" || kind === "it";
}

function isExpectRoot(node: ESTree.Node) {
  if (node.type !== "CallExpression") {
    return false;
  }

  const { callee } = node;

  return (
    (callee.type === "Identifier" && callee.name === "expect") ||
    (callee.type === "MemberExpression" &&
      callee.object.type === "Identifier" &&
      callee.object.name === "expect" &&
      !callee.computed &&
      callee.property.type === "Identifier" &&
      ["element", "poll", "soft"].includes(callee.property.name))
  );
}

function conditionalInTest(node: ESTree.Node) {
  let conditional = false;
  let child = node;

  for (let { parent } = child; parent; { parent } = parent) {
    if (isTestCallback(parent)) {
      return conditional;
    }

    if (
      ((parent.type === "IfStatement" ||
        parent.type === "ConditionalExpression") &&
        parent.test !== child) ||
      (parent.type === "SwitchStatement" && parent.discriminant !== child) ||
      (parent.type === "LogicalExpression" && parent.right === child) ||
      parent.type === "CatchClause"
    ) {
      conditional = true;
    }

    child = parent;
  }

  return false;
}

export const noConditionalExpect = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow conditional assertions, including inside test fakes.",
    },
    messages: {
      conditional:
        "An `expect` inside a branch of a test can pass silently when the branch never runs. Fix: record what the fake received and assert in the test body, outside the branch.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (isExpectRoot(node) && conditionalInTest(node)) {
          context.report({ node, messageId: "conditional" });
        }
      },
    };
  },
});
