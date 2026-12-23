---
name: keep-effect-import-names
subject: Effect modules whose names also identify JavaScript globals or
  TypeScript global types.
requirement: Keep the Effect export name unaliased, such as `Array` or `Record`,
  and qualify named uses of the native counterpart with `globalThis`, even if
  the Effect module is not imported in that file.
purpose: "Give each name one predictable meaning: `Array` is the Effect module;
  `globalThis.Array` is the native constructor."
---
Use `import { Array, Record } from "effect"`, `Array.head(items)`, `globalThis.Array.isArray(input)`, and `globalThis.Record<string, number>`. Array literals and `T[]` syntax do not name a global and need no change.