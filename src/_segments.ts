import * as Split from "./_split";
import * as Encoding from "./encoding";

const DOT_SEGMENT_RE = /^(?:\.|%2e){1,2}$/iu;

/** `%2e%2e` keeps its encoding: decoding it would create a `..` that the input did not have. */
const normalizeSegment = (segment: string): string =>
  DOT_SEGMENT_RE.test(segment) ? segment : Encoding.encodeParam(Encoding.decode(segment));

/**
 * Gives every spelling of a path the same encoding. It works on one segment at a time, so a `/` is
 * never confused with an encoded `%2F`, nor `%2F` with `%252F`.
 */
export const normalizePath = (path: string): string =>
  path.split("/").map(normalizeSegment).join("/");

/** How many segments of a URL's path are `.` or `..`, which a browser resolves instead of sending. */
export const countDotSegments = (url: string): number =>
  Split.splitAt(url, /[?#]/u)[0]
    .split(/[/\\]/u)
    .filter((segment) => DOT_SEGMENT_RE.test(segment)).length;
