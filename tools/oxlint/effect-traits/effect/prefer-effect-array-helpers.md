# `effect/prefer-effect-array-helpers`

Enforces the emptiness part of the trait [`prefer-effect-array-helpers`](../../.agents/traits/prefer-effect-array-helpers.md). Recommended severity: `error`.

## What it reports

A comparison of a `.length` with `0` or `1` that tests emptiness: `xs.length === 0`, `!== 0`, `> 0`, `<= 0`, `< 1`, `>= 1`, the same with `==` and `!=`, and each with the operands swapped (`0 === xs.length`, `0 < xs.length`, `1 > xs.length`).

## Why

`Array.isReadonlyArrayNonEmpty(xs)` narrows `xs` to a non-empty array, so `xs[0]` and `Array.headNonEmpty(xs)` need no further check, and it reads as what it tests. A length comparison narrows nothing.

## Examples

```ts
// Reported
if (decks.length === 0) { … }
editor.drafts.length > 0 ? … : …

// Allowed
if (Array.isReadonlyArrayEmpty(decks)) { … }
Array.match(decks, { onEmpty: …, onNonEmpty: … })
`${decks.length} total`
drafts.length > 1
index < items.length
```

## Exceptions

A length used as a count is not an emptiness test, so comparisons with other numbers or with variables are not reported. The rule has no types, so it can't tell a string's `.length` from an array's: test a string with `String.isEmpty` or `String.isNonEmpty` and the question doesn't come up. String and template literals are skipped.

## Left to review

Native loops and methods that Effect's `Array` module replaces. `effecttsgo/prefer-effect-array` (the Effect language service, `warn`) reports the methods; loops need judgment, because the trait allows a loop for inherently imperative work.
