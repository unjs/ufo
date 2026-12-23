import type { IsEqualResult, NoOptions } from "../_types";
import * as Normalize from "./normalize";
import * as Slash from "./slash";

/** Each option makes the comparison strict about one difference. */
export interface CompareURLOptions {
  /** `/a b` and `/a%20b` are different. */
  encoding?: boolean;
  /** `a` and `/a` are different. */
  leadingSlash?: boolean;
  /** `/a` and `/a/` are different. */
  trailingSlash?: boolean;
}

const canonical = (url: string, options: CompareURLOptions): string => {
  const encoded = options.encoding === true ? url : Normalize.normalizeURL(url);

  const trailing =
    options.trailingSlash === true ? encoded : Slash.withoutTrailingSlash(encoded, true);

  return options.leadingSlash === true ? trailing : Slash.withLeadingSlash(trailing);
};

export function isEqual<
  const A extends string,
  const B extends string,
  const Options extends CompareURLOptions = NoOptions,
>(a: A, b: B, options?: Options): IsEqualResult<A, B, Options>;
export function isEqual(a: string, b: string, options?: CompareURLOptions): boolean;
/**
 * Checks if two URLs mean the same. Differences in encoding and in the slashes around the path do
 * not count, unless an option makes them count.
 *
 * An encoded delimiter is not the delimiter: `/a%2Fb` and `/a/b` are different.
 *
 * @example
 *
 * ```js
 * isEqual("/foo bar", "foo%20bar/"); // true
 * isEqual("/foo/?a=1", "/foo?a=1"); // true
 * isEqual("/foo", "foo", { leadingSlash: true }); // false
 * ```
 *
 * @group checks
 */
export function isEqual(a: string, b: string, options: CompareURLOptions = {}): boolean {
  return canonical(a, options) === canonical(b, options);
}

export function isSamePath<const A extends string, const B extends string>(
  a: A,
  b: B
): IsEqualResult<A, B, { leadingSlash: true }>;
export function isSamePath(a: string, b: string): boolean;
/**
 * `isEqual`, with a leading slash that counts.
 *
 * @example
 *
 * ```js
 * isSamePath("/foo", "/foo/"); // true
 * isSamePath("/foo", "foo"); // false
 * ```
 *
 * @group checks
 */
export function isSamePath(a: string, b: string): boolean {
  return isEqual(a, b, { leadingSlash: true });
}
