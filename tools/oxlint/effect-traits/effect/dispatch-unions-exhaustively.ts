import type { CreateRule } from "vite-plus/lint/plugins";

const rule: CreateRule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Dispatch on a case with a matcher, never `switch` (dispatch-unions-exhaustively).",
      url: "https://github.com/devinjameson/effect-traits/blob/main/oxlint/effect/dispatch-unions-exhaustively.md",
    },
  },
  create: (context) => ({
    SwitchStatement: (node) => {
      context.report({
        node,
        message:
          "Dispatch with the union's own matcher, a handler record or `Match` instead of `switch` (dispatch-unions-exhaustively).",
      });
    },
  }),
};

export default rule;
