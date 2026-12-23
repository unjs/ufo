---
name: give-each-step-one-job
subject: Callbacks passed to collection and Option combinators such as
  `flatMap`, `map` and `match`.
requirement: A step either decides which items to keep, transforms each item,
  or collects the result, not more than one of these. Don't return `[x]` or
  `[]` from a flatMap callback, or put a ternary that yields an empty result
  inside a match branch, to filter and transform at once. Write the steps
  Effect names, in order, such as `filter` then `map`, or `Option.filter` then
  `Option.map` then `Option.toArray`, and use a union's guard as the filter so
  the type narrows. Use `filterMap` only when the test and the transformation
  are one computation, such as a decode.
applicability: A flatMap whose callback returns a real list per item (an item's
  children, a slide's lines) is a flatMap. A match whose two branches compute
  different values, such as a default or a fold, is a match.
purpose: Each step is one word the reader already knows, there is one source of
  the empty result, and a filter by a guard narrows the type for the steps
  after it.
---
```ts
// Avoid
Array.flatMap(calls, (call) =>
  Option.match(proposedChangeOf(call), {
    onNone: () => [],
    onSome: (change) =>
      ProposedChange.guards.DeleteSlide(change) ? [change.slideId] : []
  }))
Option.match(imported.title, {
  onNone: () => [],
  onSome: (title) => title === state.title ? [] : [RenameDeck.make({ title })]
})

// Prefer
pipe(
  calls,
  Array.map(proposedChangeOf),
  Array.getSomes,
  Array.filter(ProposedChange.guards.DeleteSlide),
  Array.map((change) => change.slideId)
)
pipe(
  imported.title,
  Option.filter((title) => title !== state.title),
  Option.map((title) => RenameDeck.make({ title })),
  Option.toArray
)
```
