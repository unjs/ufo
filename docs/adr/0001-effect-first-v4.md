# ADR 0001: Effect-first v4

Status: accepted, 2026-12-23. This is the binding spec for the v4 rewrite.

## Context

v3 had zero runtime dependencies and reported failure in three ways: it threw `TypeError`, returned `undefined`, or returned `""` for a missing URL component. v4 is written for Effect 4 programs. It is a breaking release.

## Decisions

### 1. Effect is a peer dependency

`effect` is in `peerDependencies` (`^4.2.1`) and `devDependencies` (`4.2.1`). The v3 check that the package has no runtime dependencies is removed, and nothing replaces it.

### 2. Functions that cannot fail stay plain

URL work is pure and synchronous. A function with no failure returns its value directly: no `Effect`, no service, no layer. Every literal-preserving return type stays.

### 3. Synchronous failure is `Result`

A function that can fail returns `Result.Result<A, E>`. `Result` needs no runtime. Inside `Effect.gen`, `yield* Effect.fromResult(...)` turns it into an Effect. Errors are `Schema.TaggedError` classes in `src/errors.ts`, one per reason, with typed fields and a `message` getter in the form `<what>. <why>. Fix: <step>`.

| Function | Error | Fields |
| --- | --- | --- |
| `withPort` | `InvalidPort` | `port: string \| number` |
| `withPathParameters` | `MissingPathParameter` | `parameter: string`, `template: string` |
| `withPathParameters` | `PathTraversal` | `path: string`, `template: string` |
| `withPathParameters` | `InvalidDelimiters` | `open: string`, `close: string`, `reason: "Empty" \| "Identical"` |

- `withPort` accepts an integer from 1 to 65535, as a number or as a string of digits. It validates before it looks at the input. A valid constant port has error type `never`, and an invalid one has success type `never`.
- `withPathParameters` always returns a `Result`. `onMissing` is `"Leave" | "Fail" | "Empty"`; `"Fail"` replaces `"throw"`. A key whose value is `undefined` is missing.
- `PathTraversal` means that a value added a `.` or `..` segment, a host or a scheme. The function fills the template a second time with plain values, and compares where the two results lead. Percent-encoding does not help there, because browsers also resolve `%2e%2e`.
- The error type lists only what the arguments can cause: `MissingPathParameter` when `onMissing` can be `"Fail"`, `InvalidDelimiters` when the delimiters are not known to be valid, `PathTraversal` unless the template and the values are known to be safe.
- Literal results are kept inside the success type, for example `Result<"http://a.com:80/", never>`.

### 4. Absence is `Option`

- `parseHost(...).port` is `Option<string>`.
- `parseFilename(...)` returns `Option<string>`.
- `ParsedURL` is:

```ts
{
  protocol: Option<string>; // lower case, with the colon
  auth: Option<string>; // None when there is no userinfo or it is empty
  host: Option<string>;
  pathname: string;
  search: string;
  hash: string;
}
```

`pathname`, `search` and `hash` stay strings: empty and absent mean the same there. The `href` field and the `Symbol.for("ufo:protocolRelative")` key are removed.

`host` is `Some` exactly when the URL has an authority, and the authority is read as browsers do:

| Input                                                 | `protocol`      | `host`          |
| ----------------------------------------------------- | --------------- | --------------- |
| `http://a.com/x`, `http:///a.com/x`                   | `Some("http:")` | `Some("a.com")` |
| `//a.com/x`, `///a.com/x`, `\\a.com/x`                | `None`          | `Some("a.com")` |
| `file:///x`                                           | `Some("file:")` | `Some("")`      |
| `file:/x`, `http:a.com`, `mailto:a@b`, `javascript:x` | `Some(...)`     | `None`          |
| `/x`, `x`, `?a`                                       | `None`          | `None`          |

`stringifyParsedURL` writes `//` exactly when `host` or `auth` is `Some`. This replaces the symbol. It still accepts a partial object; a missing key means `None` or `""`.

`http:a.com` has no host here although browsers go to `a.com`. The text has no authority, and v3 did the same. The README tells users to decide on a host with `toURL`.

Parsed values are readonly. Internals build a new value; they do not mutate one.

### 5. Schemas are the contract for parsed values

`src/schema.ts` exports `ParsedURL`, `ParsedPath`, `ParsedAuth` and `ParsedHost` as `Schema.Struct`s; each type is derived from its schema and has the same name. `src/codec.ts` exports `ParsedURLFromString`, a codec from `string` that decodes with `parseURL` and encodes with `stringifyParsedURL`. The parse functions build plain objects and do not run schema decoding.

### 6. Encoding is total

v3 threw `URIError` on a lone surrogate, in `encode` and everything built on it, and `RangeError` on punycode overflow. In v4:

- `encode` calls `toWellFormed()` first, so a lone surrogate becomes U+FFFD. `URLSearchParams` does the same.
- `encodeHost` percent-encodes a label of more than 255 characters. Punycode takes quadratic time, and DNS allows 63 characters.

A circular object passed as a query value is a programming mistake and still throws.

### 7. Removed

- `$URL` and `createURL`, deprecated in v3.
- The `typeof base !== "string"` check in `resolveURL`. The types already exclude it.

### 8. Behaviour that changes from v3

Output stays the same as v3 for ordinary input. The differences are bug fixes, and `docs/migration-v4.md` lists them:

- Control characters, backslashes and extra slashes are read as browsers read them.
- `isScriptProtocol` accepts a whole URL, and functions that parse a URL leave a script URL as it is.
- `isEqual` and `isSamePath` compare normalised URLs, so the query, the fragment and encoded delimiters count.
- `encodeParam` encodes the `%` of `%2F`.
- `withHost` leaves a URL without a host unchanged, and replaces the port too.
- The slash functions look only at the path when their second argument is `true`.

Every security guard stays: null-prototype query objects, ignored `__proto__`/`constructor`/`prototype` keys, collapsed leading `//` in `joinURL` and `withBase`, script-scheme detection after stripping tab and newline, structural encoding in `encodeHost`, and the linear placeholder scanner.

### 9. Toolchain

Vite+ runs everything, and the checks follow [Rat Stack](https://ratstack.sh)'s "smallest useful floor": strict types with Effect diagnostics, type-aware lint, a format check, behaviour tests with `@effect/vitest`, and a fail-closed commit gate plus CI. `vp run test` is the only gate, and it is the same locally, in the hook and in CI.

Vite+ type-checks and lints with `tsrs`. `@effect/tsgo` patches `tsrs`, TypeScript and Oxlint in `prepare`, so `vp check`, `tsc` and the editor all know the Effect rules. `tsrs` is overridden to 7.1.0, because Vite+ ships a release candidate. The Effect presets report warnings, and the gate denies warnings, so no rule is listed again.

A lint rule is off only when it conflicts with Effect's own style or bans ordinary syntax. A rule that never fires stays on.

Lint plugins are vendored under `tools/oxlint`, with sources in its `PROVENANCE.md`: Dillon Mulroy's `anti-slop` and `landmines` (MIT), rat-stack's own plugins (MIT), and Devin Jameson's `effect-traits`. The `effect-traits` repository has no LICENSE file; its README tells projects to copy and commit the rules. The rules themselves are in `.agents/traits/` and bind every changed line. None of this is in the published package.

Rat Stack's comment ban is not adopted for `src/`, because `automd` builds `docs/api.md` from the JSDoc there.

Not adopted, because this is a single pure library: Alchemy, Turbo, Lefthook (Vite+ covers both), XState, services and layers.

### 10. Data-last forms

Functions that change a URL and take one required argument also accept that argument alone and return `(input) => result`, so they work in `pipe`: `withBase`, `withoutBase`, `withQuery`, `filterQuery`, `withFragment`, `withHost`, `withPort`, `withProtocol`. Literal types are kept in both forms.

The public function holds only the overloads and one line: `return DataLast.applyDataLast(parameters, changeX)`. The work is in a private `changeX(input, value)`. `src/utils/_data-last.ts` decides by the number of arguments, never by `undefined` or a type test, so a wrong call cannot turn into a function that does nothing. `Function.dual` is not used, because it cannot carry the literal overloads without a type assertion. `withBase` is the one exception: its optional third argument needs its own dispatch.

`withPathParameters` has no data-last form, because its parameters are checked against the template, which is not known yet.

### 11. Type strictness is part of the contract

The v3 literal inference is not weakened by the move to Effect:

- A literal input gives an exact result inside `Option` and `Result`: `Option.Some<"a.com">`, `Option.None<never>`, `Result<"http://a.com:80/", never>`.
- Exact types are claimed only when certain. A wide `string`, or a template literal type with a hole, gives the plain wide type. The one exception is the last segment of `joinURL` when its start is known: ``joinURL("/api", `user/${id}`)`` is `` `/api/user/${string}` ``.
- An error channel lists only the errors the given options can cause.
- Internally `src/_types.ts` keeps v3's flat state, where `""` means absent. Only `PublicParseURL`, `ParseHostResult` and `ParseFilename` turn it into `Option`.
- `tests/types-effect.test-d.ts` and `tests/types.test-d.ts` pin this. An expectation in them changes only when this document says the API changed, never to make a build pass. No `any`, no `as` other than `as const`, and no new `@ts-expect-error` outside type tests.

### 12. Module imports

Inside `src/`, a project module is imported as a namespace (`import * as Parse from "./parse"`), following `import-modules-as-namespaces`; types may be imported by name. The published barrel keeps flat function names, because the package is the namespace: `import * as Url from "better-ufo"`.

### 13. Values are validated with Schema

A rule about a value is a schema in `src/schema.ts`, not a hand-written check. `Port` is an integer from 1 to 65535, and `withPort` decodes with it and maps the failure to `InvalidPort`. Runtime type tests use `Predicate`. String scanning on hot paths stays plain code.

### 14. Bridge to the platform URL

`toURL(input, base?)` converts a string or a `ParsedURL` to a `URL` through `effect/http/Url`, and returns `Result<URL, Cause.IllegalArgumentError>`. Effect's unstable and experimental modules may be used; each one is listed in `allowedUnstableApis` in `tsconfig.json`. An unstable module can break in an Effect minor release, so the README says which function depends on it.

The README's first section says when to use which: Effect's `Url` for absolute URLs, better-ufo for paths, relative URLs, joining and literal types.

### 15. A literal type is never wrong

v3 claimed some constants that the runtime did not return: `withBase("", "/b")` was typed `"/b/"` and returned `"/b"`. In v4 a constant type equals the runtime value, or the type is wide. Wide is allowed, wrong is not.

- **One URL model.** `src/_types.ts` parses a literal once (`ParseURLState`). Every edit replaces parts of that state and prints it again (`EditURL`), as the runtime does. There is no second, simpler parser for one function.
- **A union gives the union of the results.** Each public type distributes over its inputs, because a conditional type that sees the whole union gives one wrong answer for all members.
- **Query strings are ordered tuples** of entries, so a merge keeps the order and stays exact.
- **The golden rule of generics.** A type parameter relates at least two types: an input to the output, or one input to another. A parameter used only in the return type is a hidden cast, so `parseQuery<T>()` and `getQuery<T>()` are removed. To get a typed query, decode the result with a Schema.
- **A test compares types with values.** `tests/types-runtime.test.ts` calls the functions with ordinary and hostile inputs, and fails when the inferred constant differs from the returned value.

### 16. Tests

Vite+ runs the tests (`vp test`), and test files import from `@effect/vitest`. Rules that hold for every input are property tests (`it.prop`) with the library's own schemas as generators, in `tests/properties.test.ts`. `it.effect` is only for tests that run an Effect. The gate requires 95% coverage of `src/`.

Test code follows the same style as `src/`. JSON fixtures are decoded with Schema in `tests/fixtures.ts`, not checked with hand-written type guards. A `Result`, `Option` or tagged error is compared as a whole value, never unwrapped first or checked by `_tag`. Generated URLs come from `UrlText` in `tests/generators.ts`, because random text rarely reaches the host or query code. Native calls stay where the platform is the oracle, such as `URLSearchParams`.

### 17. Releases are staged

A tag starts `publish.yml`. Its first job builds and tests without a cache and makes one tarball. Its second job is the only one with `id-token: write`; it installs nothing, and it stages that tarball with `npm stage publish`. A maintainer approves the version with 2FA. So neither a compromised dependency nor a stolen GitHub token can release a version alone, as long as the npm and GitHub settings in `CONTRIBUTING.md` are in place.

### 18. Node.js 22 stays supported

Node.js 22 gets security fixes until 2027-04-30, and the library needs nothing newer. CI tests 22, 24 and 26. Development uses 26.
