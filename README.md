# better-ufo

[![npm version](https://npmx.dev/api/registry/badge/version/better-ufo)](https://npmx.dev/package/better-ufo) [![CI](https://github.com/silverfish2525/better-ufo/actions/workflows/ci.yml/badge.svg)](https://github.com/silverfish2525/better-ufo/actions/workflows/ci.yml) [![license](https://img.shields.io/github/license/silverfish2525/better-ufo)](./LICENSE)

URL utilities for [Effect](https://effect.website): parse, join, normalise and edit URLs, including relative ones.

- **Exact types.** A constant input gives a constant type where it can be computed, and `string` otherwise. A constant type is always the value you get at runtime.
- **Typed errors.** Failure is a `Result`, and absence is an `Option`. Nothing throws on a strange URL.
- **Safe by default.** Joined paths cannot turn into another host, and a query cannot pollute a prototype.

## Install

```sh
pnpm add better-ufo effect
```

`effect` 4.2.1 or later is a peer dependency. The package is ESM only and needs Node.js 22 or later. It also runs in browsers, workers, Deno and Bun.

## Use

```ts
import { joinURL, normalizeURL, withQuery } from "better-ufo";

joinURL("https://api.com/", "/users", "42"); // "https://api.com/users/42"
withQuery("/search?page=1", { q: "a b" }); // "/search?page=1&q=a+b"
normalizeURL("HTTP://Foo.com/a b"); // "http://foo.com/a%20b"
```

The type of each result above is that exact string, not `string`.

### Parse

```ts
import { parseURL } from "better-ufo";

const url = parseURL("https://foo.com/a?b=1#c");

url.host; // Option.some("foo.com")
url.auth; // Option.none()
url.pathname; // "/a"
url.search; // "?b=1"
```

### Handle a failure

`withPort`, `withPathParameters` and `toURL` can fail, so they return a `Result`. The error type lists only what can go wrong with the arguments you gave.

```ts
import { withPathParameters, withPort } from "better-ufo";

withPathParameters("/users/{id}", { id: "a/b" }); // Result.succeed("/users/a%2Fb")
withPathParameters("/users/{id}", { id: ".." }); // fails with PathTraversal
withPort("http://foo.com/a", 8080); // Result.succeed("http://foo.com:8080/a")
withPort("http://foo.com/a", 0); // fails with InvalidPort
```

In an Effect program:

```ts
import { withPort } from "better-ufo";
import { Effect } from "effect";

const program = (port: number) =>
  Effect.fromResult(withPort("http://foo.com", port)).pipe(
    Effect.catchTag("InvalidPort", () => Effect.succeed("http://foo.com"))
  );
```

### Pipe

```ts
import { withHost, withProtocol, withQuery } from "better-ufo";
import { pipe } from "effect";

pipe("http://old.com/a", withHost("new.com"), withProtocol("https://"), withQuery({ v: 2 }));
// "https://new.com/a?v=2"
```

## Functions

[The API reference](./docs/api.md) has an example for each one.

| Task | Functions |
| --- | --- |
| Parse and write | `parseURL` `parsePath` `parseHost` `parseAuth` `parseFilename` `stringifyParsedURL` `toURL` |
| Join and resolve | `joinURL` `joinRelativeURL` `resolveURL` `withBase` `withoutBase` `withPathParameters` |
| Clean and compare | `normalizeURL` `cleanDoubleSlashes` `isEqual` `isSamePath` |
| Query | `getQuery` `withQuery` `withoutQuery` `filterQuery` `parseQuery` `stringifyQuery` `encodeQueryItem` |
| Host and protocol | `withHost` `withoutHost` `withPort` `withoutPort` `withoutAuth` `withProtocol` `withHttp` `withHttps` `withoutProtocol` |
| Slashes and fragment | `withLeadingSlash` `withoutLeadingSlash` `withTrailingSlash` `withoutTrailingSlash` `withFragment` `withoutFragment` |
| Check | `isRelative` `isEmptyURL` `isNonEmptyURL` `isScriptProtocol` `isSpecialScheme` `hasProtocol` `hasLeadingSlash` `hasTrailingSlash` |
| Encode and decode | `encode` `encodePath` `encodeParam` `encodeQueryKey` `encodeQueryValue` `encodeHash` `encodeHost` `decode` `decodePath` `decodeQueryKey` `decodeQueryValue` |
| Schemas | `ParsedURL` `ParsedPath` `ParsedHost` `ParsedAuth` `Port` `ParsedURLFromString` |
| Errors | `InvalidPort` `MissingPathParameter` `PathTraversal` `InvalidDelimiters` |

## Or Effect's own `Url`?

Effect's `effect/http/Url` works on platform `URL` objects, which are always absolute. Use it when that is all you have. Use better-ufo for paths and relative URLs, for joining, and for exact types. `toURL` goes from one to the other. It uses that unstable Effect module, so it can change in a minor release of Effect.

## Security

- `joinURL` and `withBase` never turn a path into a host: `joinURL("/", "//evil.com")` is `"/evil.com"`.
- `withPathParameters` encodes each value, and refuses one that adds a `.` or `..` segment, a host or a scheme.
- `isScriptProtocol` finds `javascript:`, `data:`, `blob:` and `vbscript:`, also when tabs or newlines hide it.
- `parseQuery` drops the keys `__proto__`, `constructor` and `prototype`.

**To decide if a host is allowed, compare `toURL(input).host`, not `parseURL(input).host`.** Browsers read `http:evil.com` as a host and `http://256` as `0.0.1.0`. `parseURL` keeps both as they are written.

Report a vulnerability as [SECURITY.md](./SECURITY.md) describes.

## Upgrade from v3

v4 is written for Effect, so it is a breaking release. [The migration guide](./docs/migration-v4.md) lists each change and what to do. Stay on v3 if you do not use Effect.

## Credits

A fork of [unjs/ufo](https://github.com/unjs/ufo) by Pooya Parsa and contributors. [CREDITS.md](./CREDITS.md) names the work that this fork took over. [MIT](./LICENSE).
