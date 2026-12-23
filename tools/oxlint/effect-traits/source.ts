import type { Context, ESTree } from "vite-plus/lint/plugins";

export type Node = ESTree.Node;

export const isBlankLineBetween = (context: Context, from: number, to: number): boolean =>
  /\n[ \t]*\r?\n/.test(context.sourceCode.text.slice(from, to));

export const startOfNextLine = (context: Context, offset: number): number => {
  const newline = context.sourceCode.text.indexOf("\n", offset);
  return newline === -1 ? context.sourceCode.text.length : newline + 1;
};

export const isSameLine = (context: Context, from: number, to: number): boolean =>
  !context.sourceCode.text.slice(from, to).includes("\n");

export const memberName = (node: Node | null | undefined): string | undefined => {
  if (node?.type !== "MemberExpression" || node.computed) return undefined;
  return node.property.type === "Identifier" ? node.property.name : undefined;
};

export const objectName = (node: Node | null | undefined): string | undefined => {
  if (node?.type !== "MemberExpression") return undefined;
  return node.object.type === "Identifier" ? node.object.name : undefined;
};

export const isCallOf = (
  node: Node | null | undefined,
  object: string,
  property: string
): boolean =>
  node?.type === "CallExpression" &&
  objectName(node.callee) === object &&
  memberName(node.callee) === property;

export const propertyKey = (node: Node): string | undefined => {
  if (node.type !== "Property" || node.computed) return undefined;
  if (node.key.type === "Identifier") return node.key.name;
  return node.key.type === "Literal" && typeof node.key.value === "string"
    ? node.key.value
    : undefined;
};

export const isFunction = (node: Node): boolean =>
  node.type === "FunctionExpression" ||
  node.type === "ArrowFunctionExpression" ||
  node.type === "FunctionDeclaration";

export const containsDelegatedYield = (node: Node): boolean => {
  let found = false;
  const visit = (value: unknown): void => {
    if (found || value === null || typeof value !== "object") return;
    if (globalThis.Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const child = value as Node;
    if (typeof child.type !== "string") return;
    if (child.type === "YieldExpression" && child.delegate) {
      found = true;
      return;
    }
    if (isFunction(child)) return;
    for (const [key, entry] of Object.entries(child)) {
      if (key !== "parent") visit(entry);
    }
  };
  visit(node);
  return found;
};
