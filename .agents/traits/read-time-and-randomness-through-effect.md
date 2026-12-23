---
name: read-time-and-randomness-through-effect
subject: Application-owned TypeScript that reads the current time or produces
  random values, tokens or IDs.
requirement: Read the time through `Clock` (such as `Clock.currentTimeMillis`
  or `DateTime.now`) and random values through Effect's `Random` or
  `SecureRandom` service, inside the Effect that needs them. Do not call
  `Date.now()`, `new Date()`, `Math.random()`, `crypto.randomUUID()` or
  `crypto.randomBytes()` directly. In an Effect UI component, obtain such a
  value in a Command's Effect and carry it in the result message; never
  compute it in `update`, `init` or while building a Command's arguments.
applicability: Code with no Effect context, such as a Schema default or a
  synchronous constructor, may use `SecureRandom`'s `*Unsafe` functions.
purpose: >-
  `update` stays pure and replayable, and tests control time and
  randomness with `TestClock` or a seeded service instead of waiting or
  guessing.
---
Provide `SecureRandom.layerWebCrypto` (from `effect/crypto`) where the service is used; it works in
browsers and Node.
