import { Array, Predicate, String } from "effect";

import * as Split from "../_split";
import type { JoinRelativeURLResult, JoinURLResult } from "../_types";
import * as Modify from "./_modify";
import * as Predicates from "./predicates";
import type { JoinURLOptions } from "./protocol";
import * as Protocol from "./protocol";
import * as Slash from "./slash";

const appendSegment = (url: string, segment: string): string =>
  url === "" ? segment : Slash.withTrailingSlash(url) + segment.replace(/^\.?\//u, "");

export function joinURL<const Base extends string, const Rest extends readonly string[]>(
  base: Base,
  ...input: Rest
): JoinURLResult<Base, Rest>;
export function joinURL(base: string, ...input: string[]): string;
export function joinURL(base: string, ...input: [...string[], JoinURLOptions]): string;
/**
 * Joins text with exactly one slash between the parts. It joins text only: use `resolveURL` when the
 * base has a query, and `joinRelativeURL` to follow `..`.
 *
 * A result such as `//evil.com` would be a host, so its leading slashes are collapsed when the base
 * has none. Pass `{ allowProtocolRelative: true }` as the last argument if you mean the host.
 *
 * @example
 *
 * ```js
 * joinURL("https://a.com/", "/b", "./c"); // "https://a.com/b/c"
 * joinURL("/", "//evil.com"); // "/evil.com"
 * ```
 *
 * @group paths
 */
export function joinURL(base: string, ...input: (string | JoinURLOptions)[]): string {
  const segments = input
    .filter(Predicate.isString)
    .filter((part) => Predicates.isNonEmptyURL(part));

  const options = input.find((part): part is JoinURLOptions => !Predicate.isString(part));

  return Modify.normalizeProtocolRelative(
    Array.reduce(segments, base, appendSegment),
    base,
    options
  );
}

const withoutLeadingSlashes = (part: string): string => part.replace(/^\/+/u, "");

/** Only a single slash separates, so `proxy/https://a.com` keeps its `//`. */
const splitSegments = (part: string): readonly string[] =>
  part.split(/\/(?!\/)/u).filter((segment) => segment !== "" && segment !== ".");

/** The part of the first URL that `..` can never remove: its scheme and host, or its first `/`. */
const splitRoot = (first: string) => {
  const text = Split.stripNoise(first);
  const { authority, rest } = Split.splitUrl(text);

  return {
    path: withoutLeadingSlashes(rest),
    root: text.slice(0, text.length - rest.length),
    separator: authority !== undefined || rest.startsWith("/") ? "/" : "",
  };
};

export function joinRelativeURL<const Base extends string, const Rest extends readonly string[]>(
  base: Base,
  ...input: Rest
): JoinRelativeURLResult<Base, Rest>;
export function joinRelativeURL(...parts: string[]): string;
/**
 * Joins paths and follows `./` and `../`. An absolute base keeps its host and its first `/`,
 * however many `..` follow.
 *
 * @example
 *
 * ```js
 * joinRelativeURL("/a", "../b", "./c"); // "/b/c"
 * joinRelativeURL("https://a.com/x", "../../../b"); // "https://a.com/b"
 * ```
 *
 * @group paths
 */
export function joinRelativeURL(...parts: string[]): string {
  const [first = "", ...others] = parts.filter(String.isNonEmpty);
  const { path, root, separator } = splitRoot(first);
  const canClimb = root + separator === "";
  const segments: string[] = [];
  let climbs = "";

  for (const segment of [path, ...others.map(withoutLeadingSlashes)].flatMap(splitSegments)) {
    if (!/^\.\.\/*$/u.test(segment)) {
      segments.push(segment);
    } else if (segments.pop() === undefined && canClimb) {
      climbs += "../";
    }
  }

  const joined = climbs + segments.join("/");
  const lostDot = first.startsWith("./") && climbs === "" && !joined.startsWith("./");
  const relative = lostDot ? `./${joined}` : joined;
  const url = relative === "" && root !== "" ? root : root + separator + relative;
  const endsWithSlash = (others.at(-1) ?? first).endsWith("/");

  const written = endsWithSlash && url !== "" ? Slash.withTrailingSlash(url) : url;

  return Protocol.hasProtocol(first, { acceptRelative: true })
    ? written
    : Split.asRelativePath(written);
}
