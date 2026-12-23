import { Array, Option } from "effect";

import * as Segments from "../_segments";
import * as Split from "../_split";
import type { CleanDoubleSlashes, NormalizeURL, Refine, ResolveURL } from "../_types";
import * as Encoding from "../encoding";
import * as Parse from "../parse";
import * as Query from "../query";
import type { ParsedURL } from "../schema";
import * as Modify from "./_modify";
import * as Predicates from "./predicates";
import * as Slash from "./slash";

export function cleanDoubleSlashes<const S extends string>(input: S): CleanDoubleSlashes<S>;
export function cleanDoubleSlashes(input?: string): string;
/**
 * Collapses repeated slashes in the path. A `://` stays, and so do the query and fragment.
 *
 * @example
 *
 * ```js
 * cleanDoubleSlashes("//foo//bar//"); // "/foo/bar/"
 * cleanDoubleSlashes("http://a.com//proxy//http://b.com//"); // "http://a.com/proxy/http://b.com/"
 * ```
 *
 * @group paths
 */
export function cleanDoubleSlashes(input = ""): string {
  const [path, suffix] = Split.splitAt(input, /[?#]/u);

  const cleaned = path
    .split("://")
    .map((part) => part.replaceAll(/\/{2,}/gu, "/"))
    .join("://");

  return cleaned + suffix;
}

/** Encoded letters, digits, `-`, `.` and non-ASCII text: what may stand in a host as it is. */
const ENCODED_HOST_TEXT_RE = /(?:%(?:[89a-f][\da-f]|[46][1-9a-f]|[57][\da]|3\d|2[de]))+/giu;

/** An encoded delimiter stays encoded, because it would end the host or start a port. */
const normalizeHost = (host: string): string =>
  Encoding.encodeHost(host.replaceAll(ENCODED_HOST_TEXT_RE, (text) => Encoding.decode(text)));

const normalizeAuthPart = (text: string): string =>
  encodeURIComponent(Encoding.decode(text).toWellFormed());

/** Only the first `:` separates; one in the password is data. */
const normalizeAuth = (auth: string): string => {
  const [username, rest] = Split.splitAt(auth, /:/u);

  return normalizeAuthPart(username) + (rest === "" ? "" : `:${normalizeAuthPart(rest.slice(1))}`);
};

export function normalizeURL<const S extends string>(input: S): Refine<S, NormalizeURL<S>>;
export function normalizeURL(input: string): string;
/**
 * Gives every spelling of a URL the same text: lower-case protocol and host, Punycode, and one
 * encoding for each part. It does not resolve `..`.
 *
 * @example
 *
 * ```js
 * normalizeURL("HTTP://Foo.com/a b?q=1 2#x y"); // "http://foo.com/a%20b?q=1+2#x%20y"
 * ```
 *
 * @group urls
 */
export function normalizeURL(input: string): string {
  return Modify.modifyParsedURL(input, ({ auth, hash, host, pathname, protocol, search }) => ({
    auth: Option.map(auth, normalizeAuth),
    hash: Encoding.encodeHash(Encoding.decode(hash)),
    host: Option.map(host, normalizeHost),
    // Decoding can bring out a scheme: `javascript%3Ax` is a path.
    pathname:
      Option.isNone(protocol) && Option.isNone(host)
        ? Split.asRelativePath(Segments.normalizePath(pathname))
        : Segments.normalizePath(pathname),
    search: Query.stringifyQuery(Query.parseQuery(search)),
  }));
}

const mergeSearch = (base: string, next: string): string => {
  if (next === "" || next === "?") {
    return base;
  }

  return base === "" || base === "?"
    ? next
    : Query.stringifyQuery({ ...Query.parseQuery(base), ...Query.parseQuery(next) });
};

const appendURL = (url: ParsedURL, segment: string): ParsedURL => {
  const { hash, pathname, search } = Parse.parseURL(segment);

  return {
    ...url,
    hash: hash === "" || hash === "#" ? url.hash : hash,
    pathname:
      pathname === ""
        ? url.pathname
        : Slash.withTrailingSlash(url.pathname) + Slash.withoutLeadingSlash(pathname),
    search: mergeSearch(url.search, search),
  };
};

export function resolveURL<const Base extends string, const Inputs extends readonly string[]>(
  base: Base,
  ...inputs: Inputs
): Refine<Base, ResolveURL<Base, Inputs>>;
export function resolveURL(base?: string, ...inputs: string[]): string;
/**
 * Appends paths to a URL that can have a query and fragment. Queries are merged, and the last
 * fragment wins. The host of the base never changes.
 *
 * @example
 *
 * ```js
 * resolveURL("http://foo.com/foo?a=1#top", "bar", "baz?b=2");
 * // "http://foo.com/foo/bar/baz?a=1&b=2#top"
 * ```
 *
 * @group urls
 */
export function resolveURL(base = "", ...inputs: string[]): string {
  const segments = inputs.filter((input) => Predicates.isNonEmptyURL(input));

  if (Array.isReadonlyArrayEmpty(segments)) {
    return base;
  }

  return Parse.stringifyParsedURL(Array.reduce(segments, Parse.parseURL(base), appendURL));
}
