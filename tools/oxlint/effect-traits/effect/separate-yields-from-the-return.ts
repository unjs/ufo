import type { CreateRule, ESTree } from "vite-plus/lint/plugins";

import {
  containsDelegatedYield,
  isBlankLineBetween,
  isSameLine,
  startOfNextLine,
} from "../source.ts";

type GeneratorFunction = ESTree.Function;

const rule: CreateRule = {
  meta: {
    type: "layout",
    fixable: "whitespace",
    docs: {
      description:
        "Put a blank line between a generator's last `yield*` and its `return` (separate-yields-from-the-return).",
      url: "https://github.com/devinjameson/effect-traits/blob/main/oxlint/effect/separate-yields-from-the-return.md",
    },
  },
  create: (context) => {
    const check = (fn: GeneratorFunction) => {
      if (!fn.generator || fn.body?.type !== "BlockStatement") return;
      const statements = fn.body.body;
      statements.forEach((statement, index) => {
        if (statement.type !== "ReturnStatement") return;
        if (statement.argument?.type === "YieldExpression") return;
        const lastYield = statements.slice(0, index).findLast(containsDelegatedYield);
        if (lastYield === undefined) return;
        if (isBlankLineBetween(context, lastYield.range[1], statement.range[0])) return;
        const message =
          "Put a blank line between the last `yield*` and the `return` (separate-yields-from-the-return).";
        if (isSameLine(context, lastYield.range[1], statement.range[0])) {
          context.report({ node: statement, message });
          return;
        }
        const lineStart = startOfNextLine(context, lastYield.range[1]);
        context.report({
          node: statement,
          message,
          fix: (fixer) => fixer.insertTextBeforeRange([lineStart, lineStart], "\n"),
        });
      });
    };
    return { FunctionExpression: check, FunctionDeclaration: check };
  },
};

export default rule;
