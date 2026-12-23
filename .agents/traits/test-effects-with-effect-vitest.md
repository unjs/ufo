---
name: test-effects-with-effect-vitest
subject: >-
  Tests whose code under test returns an Effect, including Effect UI's Story,
  Scene and Play harnesses.
requirement: >-
  Write them with `@effect/vitest`: `it.effect` (or `it.live`, `it.scoped`,
  `it.layer` where they fit) around an `Effect.gen` body, `assert` from
  `@effect/vitest` for values, and `deepStrictEqual` from
  `@effect/vitest/utils` for errors and causes. Do not run the Effect yourself
  inside a plain `vitest` test with `Effect.runPromise`, `Effect.runSync` or
  `ManagedRuntime`, and do not mix `expect` into an `it.effect` body.
applicability: >-
  Does not apply to tests of plain functions that return no Effect, or to
  Playwright specs, which drive a browser and use Playwright's own `test` and
  `expect`.
purpose: >-
  `it.effect` provides `TestClock` and the test services, scopes and
  interrupts the test's fibers, and reports a failure with its full Cause, so
  a test reads as one Effect from setup to assertion. A test that runs the
  Effect itself loses the test clock, leaks fibers past the test, and reports
  a rejected promise instead of the typed failure.
---
```ts
// Instead of
import { expect, it } from "vitest"

it("refuses an expired invitation", async () => {
  const exit = await Effect.runPromiseExit(open(token).pipe(Effect.provide(layer)))
  expect(Exit.isFailure(exit)).toBe(true)
})

// Write
import { assert, it } from "@effect/vitest"

it.effect("refuses an expired invitation", () =>
  Effect.gen(function*() {
    yield* TestClock.adjust("8 days")
    const error = yield* Effect.flip(open(token))

    assert.strictEqual(error._tag, "InvitationExpired")
  }).pipe(Effect.provide(layer)))
```
