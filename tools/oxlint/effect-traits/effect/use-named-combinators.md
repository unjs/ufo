# `effect/use-named-combinators`

Enforces part of the trait [`use-named-combinators`](../../.agents/traits/use-named-combinators.md). Recommended severity: `warn`.

## What it reports

The exact patterns the trait names:

- `Option.match` with `onNone: () => []` and `onSome: (a) => [x]`. That is `Option.toArray`, after `Option.map` when `x` is computed.
- `Option.match` with `onNone: () => null` or `() => undefined`. That is `Option.getOrNull` or `Option.getOrUndefined`, after `Option.map` when the value is computed.
- `Effect.matchEffect` with `onSuccess: Effect.succeed` and an `onFailure` handler. That is `Effect.catch`.
- `Result.match` with `onFailure: (e) => Effect.fail(…)` and `onSuccess: Effect.succeed` (or `(a) => Effect.succeed(a)`). That is `Effect.fromResult`, after `Result.mapError` when the failure changes.
- `Object.fromEntries(Object.entries(…)…)`. That is a `Record` function: `Record.map`, `Record.filter`, `Record.remove`.

Both data-first and data-last `match` calls count.

## Why

A named combinator is recognized at a glance. A hand-rolled one has to be read branch by branch to find out it's the same thing.

## Examples

```ts
// Reported
Option.match(upload.quota, {
  onNone: () => null,
  onSome: (quota) => quota.name,
});
Result.match(decoded, {
  onFailure: () => Effect.fail(new InvalidKey()),
  onSuccess: Effect.succeed,
});
Effect.matchEffect(effect, {
  onSuccess: Effect.succeed,
  onFailure: (error) => recover(error),
});

// Allowed
pipe(
  upload.quota,
  Option.map((quota) => quota.name),
  Option.getOrNull
);
pipe(
  decoded,
  Result.mapError(() => new InvalidKey()),
  Effect.fromResult
);
effect.pipe(Effect.catch((error) => recover(error)));
```

## Why `warn`

A match whose `onSome` branch does real work (renders a view, starts an effect) still reads as `map` then `getOrNull`, but a reviewer may judge the match clearer there. The rule points at the pattern; the fix is a judgment.

## Left to review

The trait's other cases: a flatMap of `Option.match` into `[]`/`[a]` (`Array.getSomes`), and lambdas that only forward their argument (`(a) => f(a)`), whose exceptions (indexes, widening, receivers) need types.
