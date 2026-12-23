# `effect/dispatch-unions-exhaustively`

Enforces part of the trait [`dispatch-unions-exhaustively`](../../.agents/traits/dispatch-unions-exhaustively.md). Recommended severity: `error`.

## What it reports

Every `switch` statement.

## Why

A `switch` doesn't say whether it covers every case. Adding a variant to a union then compiles without a decision about the new case. The union's own matcher (`Shape.$match`), a typed handler record or `Match.tagsExhaustive` fails to compile until the new case is handled.

## Examples

```ts
// Reported
switch (shape._tag) {
  case "Circle":
    return area(shape.radius)
  default:
    return 0
}

// Allowed
Shape.$match(shape, {
  Circle: ({ radius }) => area(radius),
  Square: () => 0
})
Match.value(shape).pipe(Match.tagsExhaustive({ Circle: …, Square: … }))
if (shape._tag === "Circle") { draw(shape) }
```

## Exceptions

None in the rule. An open set the application doesn't own, such as a parser's node types, is still written as a match that handles the cases it needs and names its fallback (`Match.orElse`), not as a `switch`.

## Left to review

Whether a match is exhaustive where it should be, and whether a partial match names its fallback. The rule only finds `switch`.
