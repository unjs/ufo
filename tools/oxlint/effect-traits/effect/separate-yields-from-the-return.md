# `effect/separate-yields-from-the-return`

Enforces the trait [`separate-yields-from-the-return`](../../.agents/traits/separate-yields-from-the-return.md). Recommended severity: `error`. Autofixable.

## What it reports

A `return` statement in the body of a generator function (`Effect.gen`, `Effect.fn`, `Option.gen`, or any `function*`) that follows a statement containing `yield*`, with no blank line between the last such statement and the `return`.

## Why

What the generator acquires stays visibly apart from what it returns, so a reader sees the steps, then the result.

## Examples

```ts
// Reported
Effect.gen(function* () {
  const client = yield* ApiClient;
  return client;
});

// Allowed
Effect.gen(function* () {
  const client = yield* ApiClient;
  const random = yield* SecureRandom.SecureRandom;

  return ({ input }) => client.send(input);
});
```

The fix adds the blank line right after the last `yield*` statement.

## Exceptions

- `return yield* …`.
- A generator with no `yield*` statement before its `return`.
- Only the generator's own top-level statements count. A `yield*` inside a nested function doesn't, and a statement that contains a `yield*` anywhere, such as an `if` block, counts as a yield.
- When the last yield and the `return` share a line, the rule reports without a fix.
