# `effect/keep-effect-import-names`

Enforces the trait [`keep-effect-import-names`](../../.agents/traits/keep-effect-import-names.md) for values. Recommended severity: `error`.

## What it reports

- An import from `effect` or `effect/…` that renames a module whose name is also a JavaScript global or a TypeScript global type: `Array`, `BigInt`, `Boolean`, `Function`, `Iterable`, `Number`, `Record`, `RegExp`, `Request`, `String` and `Symbol`. Both forms count: `import { Array as Arr } from "effect"` and `import * as Arr from "effect/Array"`.
- An unqualified use of the native `Array`, `BigInt`, `Boolean`, `Function`, `Number`, `RegExp`, `Request`, `String` or `Symbol` as a value, in a file that imports Effect's module of that name: `String(n)` in a file with `import { String as Str } from "effect"`. Write `globalThis.String(n)`, and import the module as `String`.

## Why

In a file that uses Effect's module, each name has one meaning: `String` is Effect's module, and `globalThis.String` is the native function. Importing the module under another name so that the bare name stays native gives a reader two names for one module, and one name that means something else in the next file.

## Examples

```ts
// Reported
import { Array as Arr, String as Str } from "effect"
if (Array.isArray(input)) { … }
const label = String(count)

// Allowed
import { Array, String } from "effect"
Array.head(items)
globalThis.Array.isArray(input)
const label = globalThis.String(count)

// Allowed: this file doesn't import Effect's String or Number
const label = String(count)
const size = Number(input)
```

## Exceptions

- In a file that doesn't import Effect's module of that name, the bare name is the native one, and the rule doesn't report it. The trait's wording asks for `globalThis` there too; the rule follows the narrower reading.
- A local binding named like a global (`const String = …`, a parameter) is the binding's, not the global's.
- Property names (`object.Array`, `{ Number: 1 }`) and imports from anywhere but Effect are not checked.

## Left to review

Type positions. `Array<T>` and `Record<K, V>` in a type are not reported, because Effect's own code writes `Array<T>` and the trait's wording for types is not settled. Review still applies the trait to types it names explicitly, such as `globalThis.Record<string, number>`.
