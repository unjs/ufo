import { Option, String } from "effect";

import * as Split from "./_split";
import type {
  ParseAuthResult,
  ParseFilename,
  ParseHostResult,
  ParsePath as ParsePathType,
  ParseURL,
  Refine,
  StringifyParsedURLResult,
} from "./_types";
import * as Encoding from "./encoding";
import type { ParsedAuth, ParsedHost, ParsedPath, ParsedURL } from "./schema";
import * as Protocol from "./utils/protocol";

export function parsePath<const S extends string>(
  input: S
): Refine<S, ParsePathType<S>, ParsedPath>;
export function parsePath(input?: string): ParsedPath;
/**
 * Splits text at its `?` and `#`. The parts are not decoded.
 *
 * @example
 *
 * ```js
 * parsePath("/foo?test=123#token");
 * // { pathname: "/foo", search: "?test=123", hash: "#token" }
 * ```
 *
 * @group parsing
 */
export function parsePath(input = ""): ParsedPath {
  const [beforeHash, hash] = Split.splitAt(input, /#/u);
  const [pathname, search] = Split.splitAt(beforeHash, /\?/u);

  return { hash, pathname, search };
}

/** The last `@` ends the userinfo; an earlier one belongs to it and is written as `%40`. */
const splitUserinfo = (authority: string) => {
  const at = authority.lastIndexOf("@");

  return {
    auth: authority.slice(0, Math.max(at, 0)).replaceAll("@", "%40"),
    host: authority.slice(at + 1),
  };
};

export function parseURL<const S extends string>(input: S): Refine<S, ParseURL<S>, ParsedURL>;
export function parseURL(input?: string, defaultProto?: string): ParsedURL;
/**
 * Parses any URL: absolute, `//host/path`, relative or opaque. It never fails.
 *
 * `protocol`, `auth` and `host` are `Option`s. The host is the one a browser would contact, also for
 * input such as `http:\\evil.com` or `///evil.com`. The parts are not decoded.
 *
 * @example
 *
 * ```js
 * parseURL("http://foo.com/foo?test=123#token");
 * // {
 * //   protocol: Option.some("http:"),
 * //   auth: Option.none(),
 * //   host: Option.some("foo.com"),
 * //   pathname: "/foo",
 * //   search: "?test=123",
 * //   hash: "#token",
 * // }
 *
 * parseURL("foo.com/foo").host; // Option.none(), because this is a relative path
 * parseURL("foo.com/foo", "https://").host; // Option.some("foo.com")
 * ```
 *
 * @group parsing
 */
export function parseURL(input = "", defaultProto = ""): ParsedURL {
  const text = Split.stripNoise(input);
  const scheme = Split.schemeOf(text);

  if (Protocol.isScriptProtocol(scheme)) {
    return {
      auth: Option.none(),
      hash: "",
      host: Option.none(),
      pathname: text.slice(scheme.length),
      protocol: Option.some(scheme.toLowerCase()),
      search: "",
    };
  }

  const { authority, protocol, rest } = Split.splitUrl(text);

  if (authority !== undefined) {
    const { auth, host } = splitUserinfo(authority);
    const path = protocol === "file:" ? rest.replace(/^\/(?=[A-Z]:)/iu, "") : rest;

    return {
      ...parsePath(path),
      auth: Option.liftPredicate(auth, String.isNonEmpty),
      host: Option.some(host),
      protocol: Option.liftPredicate(protocol, String.isNonEmpty),
    };
  }

  if (protocol === "" && defaultProto !== "") {
    return parseURL(defaultProto + text);
  }

  return {
    ...parsePath(rest),
    auth: Option.none(),
    host: Option.none(),
    protocol: Option.liftPredicate(protocol, String.isNonEmpty),
  };
}

export function parseAuth(): { password: ""; username: "" };
export function parseAuth<const S extends string>(input: S): ParseAuthResult<S>;
export function parseAuth(input?: string): ParsedAuth;
/**
 * Splits and decodes `username:password`.
 *
 * @example
 *
 * ```js
 * parseAuth("user:p%40ss"); // { username: "user", password: "p@ss" }
 * ```
 *
 * @group parsing
 */
export function parseAuth(input = ""): ParsedAuth {
  const [username, rest] = Split.splitAt(input, /:/u);

  return { password: Encoding.decode(rest.slice(1)), username: Encoding.decode(username) };
}

/** A name or a bracketed IPv6 address, then an optional port. */
const HOST_RE = /^(?<hostname>\[[^\]]*\]|[^/:]*)(?::(?<port>\d*))?$/u;

export function parseHost(): { hostname: ""; port: Option.None<never> };
export function parseHost<const S extends string>(input: S): ParseHostResult<S>;
export function parseHost(input?: string): ParsedHost;
/**
 * Splits a host into its name and port. An IPv6 address keeps its brackets.
 *
 * @example
 *
 * ```js
 * parseHost("foo.com:8080"); // { hostname: "foo.com", port: Option.some("8080") }
 * parseHost("[::1]"); // { hostname: "[::1]", port: Option.none() }
 * ```
 *
 * @group parsing
 */
export function parseHost(input = ""): ParsedHost {
  const { hostname = input, port = "" } = HOST_RE.exec(input)?.groups ?? {};

  return {
    hostname: Encoding.decode(hostname),
    port: Option.liftPredicate(port, String.isNonEmpty),
  };
}

const textOf = Option.getOrElse(() => "");

const withPrefix = (text: string, prefix: string): string =>
  text === "" || text.startsWith(prefix) ? text : prefix + text;

export function stringifyParsedURL<const P extends Partial<ParsedURL>>(
  parsed: P
): StringifyParsedURLResult<P>;
export function stringifyParsedURL(parsed: Partial<ParsedURL>): string;
/**
 * Writes a parsed URL as text. Missing parts are left out.
 *
 * A `?`, `#` or `/` that is needed between the parts is added, and a path that would be read as a
 * host, such as `//evil.com`, gets a single slash.
 *
 * @example
 *
 * ```js
 * const parsed = parseURL("http://foo.com/foo?test=123");
 *
 * stringifyParsedURL({ ...parsed, host: Option.some("bar.com") });
 * // "http://bar.com/foo?test=123"
 * ```
 *
 * @group parsing
 */
export function stringifyParsedURL({
  auth: maybeAuth = Option.none(),
  hash = "",
  host: maybeHost = Option.none(),
  pathname = "",
  protocol: maybeProtocol = Option.none(),
  search = "",
}: Partial<ParsedURL>): string {
  const auth = textOf(maybeAuth);
  const host = textOf(maybeHost);
  const protocol = textOf(maybeProtocol);
  const suffix = withPrefix(search, "?") + withPrefix(hash, "#");
  const hasAuthority = Option.isSome(maybeHost) || auth !== "";

  const wouldNameThePath =
    auth + host === "" &&
    (protocol === "" || (Split.needsHost(protocol) && /^[/\\]/u.test(pathname)));

  if (hasAuthority && !wouldNameThePath) {
    const userinfo = auth === "" ? "" : `${auth}@`;

    return `${protocol}//${userinfo}${host}${Split.withPathSlash(pathname)}${suffix}`;
  }

  const path = Protocol.isScriptProtocol(protocol)
    ? pathname
    : Split.collapseLeadingSlashes(pathname);

  return protocol + path + suffix;
}

export function parseFilename<const S extends string, const Strict extends boolean = false>(
  input: S,
  options?: { strict?: Strict }
): Refine<S, ParseFilename<S, Strict>, Option.Option<string>>;
export function parseFilename(
  input?: string,
  options?: { strict?: boolean }
): Option.Option<string>;
/**
 * The last segment of the path. With `{ strict: true }` it must have an extension.
 *
 * @example
 *
 * ```js
 * parseFilename("http://example.com/path/to/file.ext"); // Option.some("file.ext")
 * parseFilename("/path/to/.hidden", { strict: true }); // Option.none()
 * ```
 *
 * @group parsing
 */
export function parseFilename(
  input = "",
  { strict = false }: { strict?: boolean } = {}
): Option.Option<string> {
  const { pathname } = parseURL(input);
  const filename = pathname.slice(pathname.lastIndexOf("/") + 1);

  return Option.liftPredicate(filename, (name) => (strict ? /^.[^.]*\../su : /./su).test(name));
}
