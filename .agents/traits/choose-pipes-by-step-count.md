---
name: choose-pipes-by-step-count
subject: TypeScript code that applies Effect-style functions to a value, with
  `pipe(value, …)` or `value.pipe(…)`.
requirement: Choose the form by the number of steps applied to the value. One
  step is a direct data-first call, such as `Option.match(maybeDeck, {…})`
  rather than `pipe(maybeDeck, Option.match({…}))` and `Stream.runHead(stream)`
  rather than `stream.pipe(Stream.runHead)`. Two or more steps are one pipe of
  data-last steps, starting from the value, such as
  `pipe(calls, Array.map(proposedChangeOf), Array.getSomes)`; never nest one
  step's call inside another's. Bind an intermediate value to a name instead
  only when that name tells the reader something. Give an application-owned
  function used as a pipe step a data-last form with `Function.dual`.
applicability: One step on a subject that spans several lines, such as an
  `Effect.gen` or `Effect.fn` body, a `Layer.mergeAll(...)` or a multi-line
  object, stays `subject.pipe(step)`, so the step's arguments sit next to its
  name instead of below the body. A call that builds a value rather than
  transforming one, such as `Effect.gen(...)`, `Option.some(...)` or a
  constructor, is not a step. `sequence-effects-with-gen` decides when effects
  that run in order become a generator; this rule decides how the remaining
  calls are written.
purpose: One clear rule for every call site. A one-step pipe is ceremony
  around a single call. Nested calls read inside out, from the innermost value
  outward; a pipe starts from the value and reads in the order the steps run,
  keeps each step's arguments next to its name, and infers the types a nested
  call has to annotate.
---

```ts
// One step
// Avoid
pipe(verdict, Policy.Verdict.$match({ Allowed: …, Denied: … }))
client.verifyEmail(commandId, { token }).pipe(Effect.orDie)
// Prefer
Policy.Verdict.$match(verdict, { Allowed: …, Denied: … })
Effect.orDie(client.verifyEmail(commandId, { token }))

// One step on a multi-line subject stays a pipe
Effect.gen(function*() {
  // …
}).pipe(Effect.withSpan("AddComment"))

// Two or more steps
// Avoid: read from the inside out
Array.getSomes(Array.map(calls, proposedChangeOf))
Array.map(Array.filter(decks, (deck) => !deck.deleted), toRow)
// Prefer
pipe(calls, Array.map(proposedChangeOf), Array.getSomes)
pipe(decks, Array.filter((deck) => !deck.deleted), Array.map(toRow))
// Also fine, when the intermediate value has a name worth reading
const visible = Array.filter(decks, (deck) => !deck.deleted)
return Array.map(visible, toRow)

// Three or more steps
pipe(rival, Run.advanceTo(tick), Run.turn(steer), Run.score)
```
