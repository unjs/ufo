import { Option, Result, Schema, String } from "effect";

import * as Percent from "../_percent";
import * as Split from "../_split";
import type {
  Refine,
  WithHostResult,
  WithPortResult,
  WithoutAuthResult,
  WithoutHost,
  WithoutPortResult,
} from "../_types";
import * as Errors from "../errors";
import * as Parse from "../parse";
import * as SchemaModule from "../schema";
import * as DataLast from "./_data-last";

/** Changes the host of a URL that has one. A path, `mailto:` or an empty host has nothing to change. */
const changeAuthority = (input: string, change: (host: string) => string): string => {
  const parsed = Parse.parseURL(input);

  return parsed.host.pipe(
    Option.filter(String.isNonEmpty),
    Option.match({
      onNone: () => input,
      onSome: (host) => Parse.stringifyParsedURL({ ...parsed, host: Option.some(change(host)) }),
    })
  );
};

const changeHost = (input: string, host: string): string => {
  const parsed = Parse.parseURL(input);

  return host === "" || Option.isNone(parsed.host)
    ? input
    : Parse.stringifyParsedURL({
        ...parsed,
        host: Option.some(Percent.encodeHostDelimiters(host)),
      });
};

export function withHost<const NewHost extends string>(
  host: NewHost
): <const Input extends string>(input: Input) => WithHostResult<Input, NewHost>;
export function withHost<const Input extends string, const NewHost extends string>(
  input: Input,
  host: NewHost
): WithHostResult<Input, NewHost>;
export function withHost(input: string, host: string): string;
/**
 * Replaces the host and port of a URL that has a host. Everything else stays.
 *
 * A character that would end the host early is encoded, so the new host cannot add a path.
 *
 * @example
 *
 * ```js
 * withHost("http://user:pw@example.com:8080/x", "new.com"); // "http://user:pw@new.com/x"
 * withHost("/only/path", "new.com"); // "/only/path"
 * ```
 *
 * @group host
 */
export function withHost(
  ...parameters: DataLast.DataLastArguments<string>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, changeHost);
}

export function withoutHost<const S extends string>(input: S): Refine<S, WithoutHost<S>>;
export function withoutHost(input: string): string;
/**
 * Keeps the path, query and fragment only.
 *
 * @example
 *
 * ```js
 * withoutHost("http://example.com/foo?q=123#bar"); // "/foo?q=123#bar"
 * ```
 *
 * @group host
 */
export function withoutHost(input: string): string {
  const { hash, pathname, search } = Parse.parseURL(input);

  return Parse.stringifyParsedURL({
    hash,
    pathname: Split.asRelativePath(pathname || "/"),
    search,
  });
}

/** The last `:` starts the port, unless another `:` is before it, as in an IPv6 address. */
const stripPort = (host: string): string => host.replace(/(?<=[^:]):\d*$/u, "");

/** Digits only: `Number` would also accept `1e2`, `0x50` and `" 80 "`. */
const Digits = Schema.String.check(Schema.isPattern(/^\d+$/u));

/** A port as `withPort` takes it: a number, or a string of digits. */
const PortInput = Schema.Union([
  SchemaModule.Port,
  Digits.pipe(Schema.decodeTo(Schema.FiniteFromString), Schema.decodeTo(SchemaModule.Port)),
]);

const decodePort = Schema.decodeResult(PortInput);

const changePort = (
  input: string,
  port: string | number
): Result.Result<string, Errors.InvalidPort> =>
  Result.mapBoth(decodePort(port), {
    onFailure: () => new Errors.InvalidPort({ port }),
    onSuccess: (valid) => changeAuthority(input, (host) => `${stripPort(host)}:${valid}`),
  });

export function withPort<const Port extends string | number>(
  port: Port
): <const Input extends string>(input: Input) => WithPortResult<Input, Port>;
export function withPort<const Input extends string, const Port extends string | number>(
  input: Input,
  port: Port
): WithPortResult<Input, Port>;
/**
 * Adds or replaces the port of a URL that has a host. A port that is not an integer from 1 to 65535
 * fails with `InvalidPort`.
 *
 * @example
 *
 * ```js
 * withPort("http://example.com/x", 8080); // Result.succeed("http://example.com:8080/x")
 * withPort("http://example.com/x", 0); // Result.fail(new InvalidPort({ port: 0 }))
 * ```
 *
 * @group host
 */
export function withPort(
  ...parameters: DataLast.DataLastArguments<string | number>
):
  | Result.Result<string, Errors.InvalidPort>
  | ((input: string) => Result.Result<string, Errors.InvalidPort>) {
  return DataLast.applyDataLast(parameters, changePort);
}

export function withoutPort<const Input extends string>(input: Input): WithoutPortResult<Input>;
export function withoutPort(input: string): string;
/**
 * Removes the port.
 *
 * @example
 *
 * ```js
 * withoutPort("http://example.com:8080/x"); // "http://example.com/x"
 * ```
 *
 * @group host
 */
export function withoutPort(input: string): string {
  return changeAuthority(input, stripPort);
}

export function withoutAuth<const Input extends string>(input: Input): WithoutAuthResult<Input>;
export function withoutAuth(input: string): string;
/**
 * Removes the username and password.
 *
 * @example
 *
 * ```js
 * withoutAuth("http://user:pw@example.com/x"); // "http://example.com/x"
 * ```
 *
 * @group host
 */
export function withoutAuth(input: string): string {
  const parsed = Parse.parseURL(input);

  return Option.isNone(parsed.host)
    ? input
    : Parse.stringifyParsedURL({ ...parsed, auth: Option.none() });
}
