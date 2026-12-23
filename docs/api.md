# API

Functions that cannot fail return plain values. `withPort`, `withPathParameters` and `toURL` can fail, so they return a `Result`.

`withBase`, `withoutBase`, `withQuery`, `filterQuery`, `withFragment`, `withHost`, `withPort` and `withProtocol` also work in `pipe`: leave out the first argument, as in `pipe(url, withHost("a.com"))`.

<!-- automd:jsdocs src=../src group=parsing -->

## Parsing

### `parseAuth(input)`

Splits and decodes `username:password`.

**Example:**

```js
parseAuth("user:p%40ss"); // { username: "user", password: "p@ss" }
```

### `parseFilename(input)`

The last segment of the path. With `{ strict: true }` it must have an extension.

**Example:**

```js
parseFilename("http://example.com/path/to/file.ext"); // Option.some("file.ext")
parseFilename("/path/to/.hidden", { strict: true }); // Option.none()
```

### `parseHost(input)`

Splits a host into its name and port. An IPv6 address keeps its brackets.

**Example:**

```js
parseHost("foo.com:8080"); // { hostname: "foo.com", port: Option.some("8080") }
parseHost("[::1]"); // { hostname: "[::1]", port: Option.none() }
```

### `parsePath(input)`

Splits text at its `?` and `#`. The parts are not decoded.

**Example:**

```js
parsePath("/foo?test=123#token");
// { pathname: "/foo", search: "?test=123", hash: "#token" }
```

### `parseURL(input, defaultProto)`

Parses any URL: absolute, `//host/path`, relative or opaque. It never fails.

`protocol`, `auth` and `host` are `Option`s. The host is the one a browser would contact, also for input such as `http:\\evil.com` or `///evil.com`. The parts are not decoded.

**Example:**

```js
parseURL("http://foo.com/foo?test=123#token");
// {
//   protocol: Option.some("http:"),
//   auth: Option.none(),
//   host: Option.some("foo.com"),
//   pathname: "/foo",
//   search: "?test=123",
//   hash: "#token",
// }

parseURL("foo.com/foo").host; // Option.none(), because this is a relative path
parseURL("foo.com/foo", "https://").host; // Option.some("foo.com")
```

### `stringifyParsedURL()`

Writes a parsed URL as text. Missing parts are left out.

A `?`, `#` or `/` that is needed between the parts is added, and a path that would be read as a host, such as `//evil.com`, gets a single slash.

**Example:**

```js
const parsed = parseURL("http://foo.com/foo?test=123");

stringifyParsedURL({ ...parsed, host: Option.some("bar.com") });
// "http://bar.com/foo?test=123"
```

### `toURL(input, base?)`

Converts to the platform `URL`, through Effect's `Url` module. A relative input needs a `base`.

**Example:**

```js
toURL("/users?page=1", "https://api.com"); // succeeds with https://api.com/users?page=1
toURL("/users"); // fails with IllegalArgumentError
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=urls -->

## Urls

### `normalizeURL(input)`

Gives every spelling of a URL the same text: lower-case protocol and host, Punycode, and one encoding for each part. It does not resolve `..`.

**Example:**

```js
normalizeURL("HTTP://Foo.com/a b?q=1 2#x y"); // "http://foo.com/a%20b?q=1+2#x%20y"
```

### `resolveURL(base)`

Appends paths to a URL that can have a query and fragment. Queries are merged, and the last fragment wins. The host of the base never changes.

**Example:**

```js
resolveURL("http://foo.com/foo?a=1#top", "bar", "baz?b=2");
// "http://foo.com/foo/bar/baz?a=1&b=2#top"
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=paths -->

## Paths

### `cleanDoubleSlashes(input)`

Collapses repeated slashes in the path. A `://` stays, and so do the query and fragment.

**Example:**

```js
cleanDoubleSlashes("//foo//bar//"); // "/foo/bar/"
cleanDoubleSlashes("http://a.com//proxy//http://b.com//"); // "http://a.com/proxy/http://b.com/"
```

### `joinRelativeURL()`

Joins paths and follows `./` and `../`. An absolute base keeps its host and its first `/`, however many `..` follow.

**Example:**

```js
joinRelativeURL("/a", "../b", "./c"); // "/b/c"
joinRelativeURL("https://a.com/x", "../../../b"); // "https://a.com/b"
```

### `joinURL(base)`

Joins text with exactly one slash between the parts. It joins text only: use `resolveURL` when the base has a query, and `joinRelativeURL` to follow `..`.

A result such as `//evil.com` would be a host, so its leading slashes are collapsed when the base has none. Pass `{ allowProtocolRelative: true }` as the last argument if you mean the host.

**Example:**

```js
joinURL("https://a.com/", "/b", "./c"); // "https://a.com/b/c"
joinURL("/", "//evil.com"); // "/evil.com"
```

### `withBase(inputOrBase, baseOrOptions?, options?)`

Puts a base before a path, unless it is already there. An absolute URL stays as it is.

A path such as `//evil.com` would become a host, so its leading slashes are collapsed. Pass `{ allowProtocolRelative: true }` if you mean the host.

**Example:**

```js
withBase("/foo/bar", "/foo"); // "/foo/bar"
withBase("/foo/bar", "/baz"); // "/baz/foo/bar"
withBase("//evil.com/x", "/"); // "/evil.com/x"
```

### `withoutBase()`

Removes a base from a path. A path without that base stays as it is.

**Example:**

```js
withoutBase("/foo/bar", "/foo"); // "/bar"
withoutBase("/foobar", "/foo"); // "/foobar"
```

### `withPathParameters(template, parameters)`

Fills the placeholders of a path template. Each value is encoded, so it stays inside its segment.

A value that makes a segment `.` or `..`, or that adds a host or a scheme, fails with `PathTraversal`, because a browser would leave the path of the template. The other errors depend on the options.

**Example:**

```js
withPathParameters("/users/{id}", { id: "a/b" }); // Result.succeed("/users/a%2Fb")
withPathParameters("/users/{id}/posts", { id: ".." }); // fails with PathTraversal

withPathParameters("/users/:id:", { id: 1 }, { delimiters: [":", ":"] });
// fails with InvalidDelimiters, because both are the same
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=slashes -->

## Slashes

### `hasLeadingSlash(input)`

Checks for a slash at the start.

**Example:**

```js
hasLeadingSlash("/foo"); // true
```

### `hasTrailingSlash(input, respectQueryAndFragment)`

Checks for a slash at the end. With `true` as the second argument it looks at the end of the path, before the query and fragment.

**Example:**

```js
hasTrailingSlash("/foo/"); // true
hasTrailingSlash("/foo/?a=1", true); // true
```

### `withLeadingSlash(input)`

Makes sure there is a slash at the start. `\evil.com` becomes `/evil.com`, because browsers read `/\evil.com` as a host.

**Example:**

```js
withLeadingSlash("foo"); // "/foo"
```

### `withoutLeadingSlash(input)`

Removes one slash from the start. An empty result becomes `/`.

**Example:**

```js
withoutLeadingSlash("/foo"); // "foo"
```

### `withoutTrailingSlash(input, respectQueryAndFragment)`

Removes one slash from the end. An empty result becomes `/`.

**Example:**

```js
withoutTrailingSlash("/foo/"); // "/foo"
withoutTrailingSlash("/foo/?a=1", true); // "/foo?a=1"
```

### `withTrailingSlash(input, respectQueryAndFragment)`

Makes sure there is a slash at the end. With `true` as the second argument the slash goes to the end of the path; a fragment alone, such as `#top`, has no path and stays.

**Example:**

```js
withTrailingSlash("/foo"); // "/foo/"
withTrailingSlash("/foo?a=1", true); // "/foo/?a=1"
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=query -->

## Query

### `encodeQueryItem(key, value)`

Encodes one key and its value. An array gives one `key=value` pair for each item, `null` gives an empty value, and `undefined` gives nothing.

**Example:**

```js
encodeQueryItem("message", "Hello World"); // "message=Hello+World"
encodeQueryItem("tag", ["a", "b"]); // "tag=a&tag=b"
```

### `filterQuery()`

Keeps only the query parameters for which the predicate returns `true`.

**Example:**

```js
filterQuery("/foo?bar=1&baz=2", (key) => key !== "bar"); // "/foo?baz=2"
```

### `getQuery(input)`

Parses the query of a URL. See `parseQuery` for the rules.

**Example:**

```js
getQuery("http://foo.com/foo?test=123&unicode=%E5%A5%BD"); // { test: "123", unicode: "好" }
```

### `parseQuery(query)`

Parses and decodes a query string, with or without its `?`. A repeated key gives an array.

The keys `__proto__`, `constructor` and `prototype` are dropped, and the result has no prototype, so a query cannot pollute one. Decode the result with a Schema to get a typed query.

**Example:**

```js
parseQuery("?foo=bar&tag=a&tag=b"); // { foo: "bar", tag: ["a", "b"] }
```

### `stringifyQuery(query)`

Writes an object as a query string, without a `?`.

**Example:**

```js
stringifyQuery({ foo: "bar", tag: ["a", "b"], skipped: undefined }); // "foo=bar&tag=a&tag=b"
```

### `withoutQuery(input)`

Removes the query. The path and fragment stay.

**Example:**

```js
withoutQuery("https://a.com/b?x=1#h"); // "https://a.com/b#h"
```

### `withQuery()`

Adds or replaces query parameters. `undefined` removes one.

**Example:**

```js
withQuery("/foo?page=1", { token: "secret" }); // "/foo?page=1&token=secret"
withQuery("/foo?page=1", { page: undefined }); // "/foo"
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=fragment -->

## Fragment

### `withFragment()`

Adds or replaces the fragment. It is encoded, and its `#` is optional.

**Example:**

```js
withFragment("/foo#bar", "baz"); // "/foo#baz"
withFragment("/foo#bar", ""); // "/foo"
```

### `withoutFragment(input)`

Removes the fragment.

**Example:**

```js
withoutFragment("http://example.com/foo?q=123#bar"); // "http://example.com/foo?q=123"
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=host -->

## Host

### `withHost()`

Replaces the host and port of a URL that has a host. Everything else stays.

A character that would end the host early is encoded, so the new host cannot add a path.

**Example:**

```js
withHost("http://user:pw@example.com:8080/x", "new.com"); // "http://user:pw@new.com/x"
withHost("/only/path", "new.com"); // "/only/path"
```

### `withoutAuth(input)`

Removes the username and password.

**Example:**

```js
withoutAuth("http://user:pw@example.com/x"); // "http://example.com/x"
```

### `withoutHost(input)`

Keeps the path, query and fragment only.

**Example:**

```js
withoutHost("http://example.com/foo?q=123#bar"); // "/foo?q=123#bar"
```

### `withoutPort(input)`

Removes the port.

**Example:**

```js
withoutPort("http://example.com:8080/x"); // "http://example.com/x"
```

### `withPort()`

Adds or replaces the port of a URL that has a host. A port that is not an integer from 1 to 65535 fails with `InvalidPort`.

**Example:**

```js
withPort("http://example.com/x", 8080); // Result.succeed("http://example.com:8080/x")
withPort("http://example.com/x", 0); // Result.fail(new InvalidPort({ port: 0 }))
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=protocol -->

## Protocol

### `hasProtocol(input)`

Checks for a protocol.

**Example:**

```js
hasProtocol("https://example.com"); // true
hasProtocol("//example.com"); // false
hasProtocol("//example.com", { acceptRelative: true }); // true
hasProtocol("data:text/plain", { strict: true }); // false
```

### `isScriptProtocol(input)`

Checks for a protocol that can run code: `javascript:`, `data:`, `blob:` or `vbscript:`. It accepts a protocol or a whole URL, and sees through the characters that browsers skip.

**Example:**

```js
isScriptProtocol("javascript:alert(1)"); // true
isScriptProtocol("java\tscript:"); // true
isScriptProtocol("https://example.com"); // false
```

### `isSpecialScheme(scheme)`

Checks if a scheme is in `SPECIAL_SCHEMES`. Its colon is optional.

**Example:**

```js
isSpecialScheme("https:"); // true
isSpecialScheme("mailto"); // false
```

### `withHttp(input)`

Adds or replaces the protocol with `http://`.

**Example:**

```js
withHttp("https://example.com"); // "http://example.com"
```

### `withHttps(input)`

Adds or replaces the protocol with `https://`.

**Example:**

```js
withHttps("http://example.com"); // "https://example.com"
```

### `withoutProtocol(input)`

Removes the protocol and its slashes. The result starts with the host, so it is not a link.

**Example:**

```js
withoutProtocol("http://example.com"); // "example.com"
```

### `withProtocol()`

Adds or replaces the protocol. Write it with its slashes. The input must start with a host: in `https:///path` a browser reads `path` as the host.

**Example:**

```js
withProtocol("http://example.com", "ftp://"); // "ftp://example.com"
withProtocol("localhost:3000", "http://"); // "http://localhost:3000"
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=checks -->

## Checks

### `isEmptyURL(url)`

Checks for an empty URL or `/`.

**Example:**

```js
isEmptyURL("/"); // true
```

### `isEqual(a, b, options)`

Checks if two URLs mean the same. Differences in encoding and in the slashes around the path do not count, unless an option makes them count.

An encoded delimiter is not the delimiter: `/a%2Fb` and `/a/b` are different.

**Example:**

```js
isEqual("/foo bar", "foo%20bar/"); // true
isEqual("/foo/?a=1", "/foo?a=1"); // true
isEqual("/foo", "foo", { leadingSlash: true }); // false
```

### `isNonEmptyURL(url)`

The opposite of `isEmptyURL`.

**Example:**

```js
isNonEmptyURL("/foo"); // true
```

### `isRelative(input)`

Checks for `./` or `../` at the start.

**Example:**

```js
isRelative("./foo"); // true
isRelative("foo"); // false
```

### `isSamePath(a, b)`

`isEqual`, with a leading slash that counts.

**Example:**

```js
isSamePath("/foo", "/foo/"); // true
isSamePath("/foo", "foo"); // false
```

<!-- /automd -->

<!-- automd:jsdocs src=../src group=encoding -->

## Encoding

### `decode(text)`

Decodes percent-encoded text. Text with a malformed escape comes back unchanged.

**Example:**

```js
decode("a%20b"); // "a b"
decode("100%"); // "100%"
```

### `decodePath(text)`

Decodes a path. An encoded slash stays encoded, so the number of segments does not change.

**Example:**

```js
decodePath("/a%2Fb%20c"); // "/a%2Fb c"
```

### `decodeQueryKey(text)`

Decodes a query key. Keys and values have the same encoding.

**Example:**

```js
decodeQueryKey("a+b"); // "a b"
```

### `decodeQueryValue(text)`

Decodes a query value. `+` is a space.

**Example:**

```js
decodeQueryValue("a+b%26c"); // "a b&c"
```

### `encode(text)`

Encodes text for any part of a URL. Characters with a meaning in a URL, such as `/` and `?`, stay.

A lone surrogate becomes U+FFFD, as in `URLSearchParams`, so this never throws.

**Example:**

```js
encode("/a b"); // "/a%20b"
```

### `encodeHash(text)`

Encodes text for the fragment.

**Example:**

```js
encodeHash("a b{c}"); // "a%20b{c}"
```

### `encodeHost(name)`

Encodes a host as browsers write it: lower case, with Punycode for text that is not ASCII. A character that would end the host early, such as `/` or `@`, is percent-encoded.

**Example:**

```js
encodeHost("Müller.de"); // "xn--mller-kva.de"
encodeHost("evil.com/path"); // "evil.com%2Fpath"
```

### `encodeParam(text)`

Encodes one path segment. `/` is encoded too, so the text cannot become two segments.

It does not change `.` and `..`, which browsers resolve even when they are encoded.

**Example:**

```js
encodeParam("a/b"); // "a%2Fb"
```

### `encodePath(text)`

Encodes a path. `/` stays, and so does an encoded slash (`%2F`).

**Example:**

```js
encodePath("/a b?"); // "/a%20b%3F"
```

### `encodeQueryKey(text)`

Encodes a query key. Keys and values have the same encoding.

**Example:**

```js
encodeQueryKey("a=b"); // "a%3Db"
```

### `encodeQueryValue(input)`

Encodes a query value with the same result as `URLSearchParams`. An object is written as JSON.

**Example:**

```js
encodeQueryValue("a b&c"); // "a+b%26c"
encodeQueryValue({ a: 1 }); // "%7B%22a%22%3A1%7D"
```

<!-- /automd -->

## Schemas

| Schema | Describes |
| --- | --- |
| `ParsedURL` | `protocol`, `auth` and `host` as `Option<string>`, and `pathname`, `search` and `hash` as strings |
| `ParsedPath` | `pathname`, `search` and `hash` |
| `ParsedHost` | `hostname`, and `port` as `Option<string>` |
| `ParsedAuth` | `username` and `password`, decoded |
| `Port` | an integer from 1 to 65535 |
| `ParsedURLFromString` | a codec: decodes text with `parseURL`, and encodes with `stringifyParsedURL` |

Each type has the same name as its schema.

```js
Schema.decodeSync(ParsedURLFromString)("http://foo.com/bar").pathname; // "/bar"
```

## Errors

All are `Schema.TaggedError` classes, so `Effect.catchTag` handles them by name.

| Error | From | Reason | Fields |
| --- | --- | --- | --- |
| `InvalidPort` | `withPort` | the port is not an integer from 1 to 65535 | `port` |
| `MissingPathParameter` | `withPathParameters` | a placeholder has no value, and `onMissing` is `"Fail"` | `parameter`, `template` |
| `PathTraversal` | `withPathParameters` | a value added a `.` or `..` segment, a host or a scheme | `path`, `template` |
| `InvalidDelimiters` | `withPathParameters` | the delimiters are empty or equal | `open`, `close`, `reason` |

`toURL` fails with Effect's `Cause.IllegalArgumentError`.
