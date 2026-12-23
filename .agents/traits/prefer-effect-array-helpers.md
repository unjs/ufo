---
name: prefer-effect-array-helpers
subject: Application-owned TypeScript that tests whether an array is empty or
  derives one collection from another.
requirement: Test emptiness with `Array.isReadonlyArrayEmpty` or
  `Array.isReadonlyArrayNonEmpty` (or their mutable-array forms), not
  `.length === 0` or `.length > 0`, and use `Array.match` when both cases
  produce a value. Derive, filter, search or fold collections with Effect's
  `Array` functions, such as `map`, `filterMap`, `findFirst`, `reduce` and
  `makeBy`, rather than a `for` loop with a `let` accumulator or index.
applicability: A `for` loop or `let` is fine when the work is inherently
  imperative and reads worse as a fold, such as a sequence of effects with an
  early exit, a stateful algorithm over a mutable buffer, or a measured hot
  path. A length used as a count, such as `${decks.length} total` or
  `drafts.length > 1`, is not an emptiness test.
purpose: One vocabulary for collections; the non-empty guards narrow the type,
  and a fold names its result instead of hiding it in a mutated variable.
---
Prefer `Array.isReadonlyArrayNonEmpty(editor.drafts)` to `editor.drafts.length > 0`, and
`Array.match(decks, { onEmpty: ..., onNonEmpty: ... })` to a ternary on `decks.length === 0`.
