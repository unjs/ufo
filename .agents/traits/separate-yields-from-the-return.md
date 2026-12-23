---
name: separate-yields-from-the-return
subject: "`Effect.gen` bodies that `yield*` and then return a value."
requirement: Put one blank line between the last `yield*` statement and the
  `return`, even when there is only one yield and the body is short.
applicability: Does not apply to `return yield* ...`, or to a generator with no
  `yield*` statement before its return.
purpose: What the generator acquires stays visibly apart from what it returns.
---

```ts
Effect.gen(function*() {
  const client = yield* ApiClient
  const random = yield* SecureRandom.SecureRandom

  return ({ input }) => client.send(input)
})
```
