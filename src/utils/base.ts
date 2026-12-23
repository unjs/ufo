import { Option, Predicate } from "effect";

import * as Split from "../_split";
import type { WithBaseResult, WithoutBaseResult } from "../_types";
import * as DataLast from "./_data-last";
import * as Modify from "./_modify";
import * as Join from "./join";
import * as Predicates from "./predicates";
import type { JoinURLOptions } from "./protocol";
import * as Protocol from "./protocol";
import * as Slash from "./slash";

/** What follows the base, if the base ends at a boundary: `/foo` is not a base of `/foobar`. */
const afterBase = (input: string, base: string): Option.Option<string> => {
  const prefix = Slash.withoutTrailingSlash(base);
  const rest = input.slice(prefix.length);

  return input.startsWith(prefix) && /^(?:[/?#]|$)/u.test(rest) ? Option.some(rest) : Option.none();
};

const changeBase = (input: string, base: string, options?: JoinURLOptions): string => {
  const path = Modify.normalizeProtocolRelative(input, base, options);

  return Predicates.isEmptyURL(base) ||
    Protocol.hasProtocol(input) ||
    Option.isSome(afterBase(path, base))
    ? path
    : Join.joinURL(Slash.withoutTrailingSlash(base), path);
};

export function withBase<const Base extends string>(
  base: Base
): <const Input extends string>(input: Input) => WithBaseResult<Input, Base>;
export function withBase(base: string, options: JoinURLOptions): (input: string) => string;
export function withBase<const Input extends string, const Base extends string>(
  input: Input,
  base: Base
): WithBaseResult<Input, Base>;
export function withBase(input: string, base: string, options?: JoinURLOptions): string;
/**
 * Puts a base before a path, unless it is already there. An absolute URL stays as it is.
 *
 * A path such as `//evil.com` would become a host, so its leading slashes are collapsed. Pass
 * `{ allowProtocolRelative: true }` if you mean the host.
 *
 * @example
 *
 * ```js
 * withBase("/foo/bar", "/foo"); // "/foo/bar"
 * withBase("/foo/bar", "/baz"); // "/baz/foo/bar"
 * withBase("//evil.com/x", "/"); // "/evil.com/x"
 * ```
 *
 * @group paths
 */
export function withBase(
  inputOrBase: string,
  baseOrOptions?: string | JoinURLOptions,
  options?: JoinURLOptions
): string | ((input: string) => string) {
  return Predicate.isString(baseOrOptions)
    ? changeBase(inputOrBase, baseOrOptions, options)
    : (input) => changeBase(input, inputOrBase, baseOrOptions);
}

const stripBase = (input: string, base: string): string =>
  Predicates.isEmptyURL(base)
    ? input
    : Option.match(afterBase(input, base), {
        onNone: () => input,
        onSome: (rest) => Split.collapseLeadingSlashes(Slash.withLeadingSlash(rest)),
      });

export function withoutBase<const Base extends string>(
  base: Base
): <const Input extends string>(input: Input) => WithoutBaseResult<Input, Base>;
export function withoutBase<const Input extends string, const Base extends string>(
  input: Input,
  base: Base
): WithoutBaseResult<Input, Base>;
export function withoutBase(input: string, base: string): string;
/**
 * Removes a base from a path. A path without that base stays as it is.
 *
 * @example
 *
 * ```js
 * withoutBase("/foo/bar", "/foo"); // "/bar"
 * withoutBase("/foobar", "/foo"); // "/foobar"
 * ```
 *
 * @group paths
 */
export function withoutBase(
  ...parameters: DataLast.DataLastArguments<string>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, stripBase);
}
