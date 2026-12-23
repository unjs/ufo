# From v3 to v4

v4 is written for [Effect](https://effect.website) 4. `effect` is now a peer dependency.

## Breaking

| v3 | v4 |
| --- | --- |
| `withPort` throws a `TypeError` | returns `Result<string, InvalidPort>`; accepts only digits, not `"0x50"` or `" 80 "` |
| `withPathParameters` returns a string or throws | returns a `Result`; `onMissing: "throw"` is now `"Fail"`, and the others are `"Leave"` and `"Empty"` |
| `parseURL(x).host` is `""` or `undefined` when missing | `protocol`, `auth` and `host` are `Option<string>` |
| `parseURL(x).href`, `Symbol.for("ufo:protocolRelative")` | removed; `host` is `Some` exactly when the URL has an authority |
| `parseHost(x).port` is `string \| undefined` | `Option<string>` |
| `parseFilename(x)` is `string \| undefined` | `Option<string>` |
| `parseQuery<T>()`, `getQuery<T>()` | no type argument; decode the result with a Schema |
| `$URL`, `createURL` | removed; use `toURL` |
| `joinURL(undefined, …)` is accepted | `joinURL` needs a base, and takes strings only |

## Security

- `isScriptProtocol("javascript:alert(1)")` is `true`. v3 only recognised the bare protocol and returned `false` for a whole URL.
- `withPathParameters` fails with `PathTraversal` when a value adds a `.` or `..` segment, a host or a scheme.
- `normalizeURL`, `withoutHost` and `joinRelativeURL` keep a relative path relative: `javascript%3Ax` becomes `./javascript:x`, not a script URL.
- `withLeadingSlash` and `withoutProtocol` never return a path that a browser reads as a host.
- `encodeParam` keeps an encoded slash encoded: `%2F` becomes `%252F`. v3 returned `%2F`, which a server can decode to a slash.
- `parseURL` reads backslashes and extra slashes as browsers do, so `\\evil.com` and `///evil.com` have a host.
- `encodeHost` also encodes backslashes, spaces and control characters.
- Unusual input cannot throw: a lone surrogate becomes U+FFFD, and a label that is too long for Punycode is percent-encoded.

## Added

- Data-last forms for `pipe`: `withBase`, `withoutBase`, `withQuery`, `filterQuery`, `withFragment`, `withHost`, `withPort`, `withProtocol`.
- `toURL`, `ParsedURLFromString`, and the schemas `ParsedURL`, `ParsedPath`, `ParsedHost`, `ParsedAuth` and `Port`.

## Fixed

- A constant type always equals the value at runtime. v3 had wrong ones, such as `withBase("", "/b")`.
- `isEqual` and `isSamePath` respect the query, the fragment and encoded delimiters: `/a%2Fb` and `/a/b` are different.
- A `/` in a query or fragment no longer counts as a trailing slash when the second argument is `true`.
- `withHost` leaves a URL without a host unchanged, and replaces the port together with the host.
- Tabs and newlines, and spaces and control characters at both ends, are ignored when a URL is parsed, as in browsers.
- `withQuery`, `filterQuery`, `normalizeURL` and the host functions leave a script URL as it is, because its `?` and `#` belong to the script.
