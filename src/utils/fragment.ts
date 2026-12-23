import * as Split from "../_split";
import type { Refine, WithFragment, WithoutFragment } from "../_types";
import * as Encoding from "../encoding";
import * as DataLast from "./_data-last";

export function withoutFragment<const S extends string>(input: S): Refine<S, WithoutFragment<S>>;
export function withoutFragment(input: string): string;
/**
 * Removes the fragment.
 *
 * @example
 *
 * ```js
 * withoutFragment("http://example.com/foo?q=123#bar"); // "http://example.com/foo?q=123"
 * ```
 *
 * @group fragment
 */
export function withoutFragment(input: string): string {
  return Split.splitAt(input, /#/u)[0];
}

const changeFragment = (input: string, hash: string): string => {
  const text = hash.replace(/^#/u, "");

  return withoutFragment(input) + (text === "" ? "" : `#${Encoding.encodeHash(text)}`);
};

export function withFragment<const Hash extends string>(
  hash: Hash
): <const Input extends string>(input: Input) => Refine<Input, WithFragment<Input, Hash>>;
export function withFragment<const Input extends string, const Hash extends string>(
  input: Input,
  hash: Hash
): Refine<Input, WithFragment<Input, Hash>>;
export function withFragment(input: string, hash: string): string;
/**
 * Adds or replaces the fragment. It is encoded, and its `#` is optional.
 *
 * @example
 *
 * ```js
 * withFragment("/foo#bar", "baz"); // "/foo#baz"
 * withFragment("/foo#bar", ""); // "/foo"
 * ```
 *
 * @group fragment
 */
export function withFragment(
  ...parameters: DataLast.DataLastArguments<string>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, changeFragment);
}
