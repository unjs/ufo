---
name: sequence-effects-with-gen
subject: TypeScript code that runs one Effect after another.
requirement: >-
  When two or more effects run in order and a later one reads an
  earlier one's result, such as an `Effect.flatMap`, `Effect.andThen` or
  `Effect.tap` whose callback reads its argument, or an effect chosen by
  `Option.match` and then continued, write the sequence as `Effect.gen` or
  `Effect.fn`, binding each result by name with `yield*`. What wraps the whole
  effect, such as `provideService`, `match` or `catch` on its failure,
  `retry`, `timeout`, `withSpan` or `orDie`, stays outside the generator. The
  same holds for `Option` and `Result`: when a flatMap's callback maps or
  flatMaps again and reads the outer value, write it with `Option.gen` or
  `Result.gen`. Run effects as statements: bind each `yield*` to a name before
  the object, array or ternary that uses it, rather than yielding inside an
  object literal, an argument list or a ternary's branch.
applicability: Steps that only transform one effect's value or failure, such
  as `Effect.map` then `Effect.orDie`, need no generator. Neither does a single
  `flatMap` into one more call with nothing after it. This rule decides when a
  sequence becomes a generator; `choose-pipes-by-step-count` decides how the
  remaining calls are written.
purpose: Named bindings read top to bottom in the order the steps run. A
  flatMap chain hides each intermediate value in a callback parameter and
  mixes the sequence with the plumbing that wraps it.
---

```ts
// Avoid
Option.match(maybeCommandId, {
  onNone: () => MutationClient.newCommandId,
  onSome: Effect.succeed
}).pipe(
  Effect.flatMap((commandId) => client.verifyEmail(commandId, { token })),
  Effect.match({ onSuccess: toVerified, onFailure: toRefused }),
  Effect.map((verifyState) => CompletedVerifyEmail({ verifyState })),
  Effect.provideService(SecureRandom.SecureRandom, random)
)

// Prefer
Effect.gen(function*() {
  const commandId = yield* Option.match(maybeCommandId, {
    onNone: () => MutationClient.newCommandId,
    onSome: Effect.succeed
  })
  const verifyState = yield* Effect.match(
    client.verifyEmail(commandId, { token }),
    { onSuccess: toVerified, onFailure: toRefused }
  )

  return CompletedVerifyEmail({ verifyState })
}).pipe(Effect.provideService(SecureRandom.SecureRandom, random))

// Option sequences, and yields bound before they're used
// Avoid
Option.getOrElse(
  Option.flatMap(maybeShown, (shown) =>
    Option.map(Array.findFirstIndex(slides, (s) => s.id === shown.slideId),
      (index) => ({ index, click: shown.click }))),
  () => fallback
)
return { members: Option.isSome(maybeOwner) ? yield* membersOf(…) : [], now: yield* Clock.currentTimeMillis }

// Prefer
const maybeOnScreen = Option.gen(function*() {
  const shown = yield* maybeShown
  const index = yield* Array.findFirstIndex(slides, (s) => s.id === shown.slideId)

  return { index, click: shown.click }
})
const members = Option.isSome(maybeOwner) ? yield* membersOf(…) : []
const now = yield* Clock.currentTimeMillis

return { members, now }
```
