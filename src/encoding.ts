import { Option, Predicate, Result, Schema } from "effect";

import * as Percent from "./_percent";
import * as Punycode from "./_punycode";
import type {
  DecodePathResult,
  DecodeQueryResult,
  DecodeResult,
  EncodeHashResult,
  EncodeHostResult,
  EncodeParamResult,
  EncodePathResult,
  EncodeQueryResult,
  EncodeResult,
  QueryValue,
} from "./_types";

export function encode<const S extends string>(text: S): EncodeResult<S>;
export function encode(text: string | number): string;
/**
 * Encodes text for any part of a URL. Characters with a meaning in a URL, such as `/` and `?`, stay.
 *
 * A lone surrogate becomes U+FFFD, as in `URLSearchParams`, so this never throws.
 *
 * @example
 *
 * ```js
 * encode("/a b"); // "/a%20b"
 * ```
 *
 * @group encoding
 */
export function encode(text: string | number): string {
  return encodeURI(`${text}`.toWellFormed()).replaceAll("%7C", "|");
}

export function encodeHash<const S extends string>(text: S): EncodeHashResult<S>;
export function encodeHash(text: string): string;
/**
 * Encodes text for the fragment.
 *
 * @example
 *
 * ```js
 * encodeHash("a b{c}"); // "a%20b{c}"
 * ```
 *
 * @group encoding
 */
export function encodeHash(text: string): string {
  return encode(text).replaceAll(/%(?:5E|7B|7D)/gu, decodeURIComponent);
}

const encodeJson = Schema.encodeResult(Schema.fromJsonString(Schema.Unknown));

const isNested = (input: QueryValue): input is Extract<QueryValue, object> =>
  Predicate.isObjectOrArray(input);

/** Only an object that contains itself fails. That is a bug in the caller, so it throws. */
const toText = (input: QueryValue): string =>
  isNested(input) ? Result.getOrThrow(encodeJson(input)) : String(input);

export function encodeQueryValue<const S extends string>(input: S): EncodeQueryResult<S>;
export function encodeQueryValue(input: QueryValue): string;
/**
 * Encodes a query value with the same result as `URLSearchParams`. An object is written as JSON.
 *
 * @example
 *
 * ```js
 * encodeQueryValue("a b&c"); // "a+b%26c"
 * encodeQueryValue({ a: 1 }); // "%7B%22a%22%3A1%7D"
 * ```
 *
 * @group encoding
 */
export function encodeQueryValue(input: QueryValue): string {
  return encode(toText(input))
    .replaceAll(/[!#$&'()+,/:;=?@|~]/gu, Percent.percentEncode)
    .replaceAll("%20", "+");
}

export function encodeQueryKey<const S extends string>(text: S): EncodeQueryResult<S>;
export function encodeQueryKey(text: string | number): string;
/**
 * Encodes a query key. Keys and values have the same encoding.
 *
 * @example
 *
 * ```js
 * encodeQueryKey("a=b"); // "a%3Db"
 * ```
 *
 * @group encoding
 */
export function encodeQueryKey(text: string | number): string {
  return encodeQueryValue(text);
}

export function encodePath<const S extends string>(text: S): EncodePathResult<S>;
export function encodePath(text: string | number): string;
/**
 * Encodes a path. `/` stays, and so does an encoded slash (`%2F`).
 *
 * @example
 *
 * ```js
 * encodePath("/a b?"); // "/a%20b%3F"
 * ```
 *
 * @group encoding
 */
export function encodePath(text: string | number): string {
  return encode(text)
    .replaceAll(/%252f/giu, "%2F")
    .replaceAll(/[#&+?]/gu, Percent.percentEncode);
}

export function encodeParam<const S extends string>(text: S): EncodeParamResult<S>;
export function encodeParam(text: string | number): string;
/**
 * Encodes one path segment. `/` is encoded too, so the text cannot become two segments.
 *
 * It does not change `.` and `..`, which browsers resolve even when they are encoded.
 *
 * @example
 *
 * ```js
 * encodeParam("a/b"); // "a%2Fb"
 * ```
 *
 * @group encoding
 */
export function encodeParam(text: string | number): string {
  return encode(text).replaceAll(/[#&+/?]/gu, Percent.percentEncode);
}

const decodeUriComponent = Option.liftThrowable(decodeURIComponent);

export function decode(): "";
export function decode<const S extends string>(text: S): DecodeResult<S>;
export function decode(text?: string | number): string;
/**
 * Decodes percent-encoded text. Text with a malformed escape comes back unchanged.
 *
 * @example
 *
 * ```js
 * decode("a%20b"); // "a b"
 * decode("100%"); // "100%"
 * ```
 *
 * @group encoding
 */
export function decode(text: string | number = ""): string {
  return Option.getOrElse(decodeUriComponent(`${text}`), () => `${text}`);
}

export function decodePath<const S extends string>(text: S): DecodePathResult<S>;
export function decodePath(text: string): string;
/**
 * Decodes a path. An encoded slash stays encoded, so the number of segments does not change.
 *
 * @example
 *
 * ```js
 * decodePath("/a%2Fb%20c"); // "/a%2Fb c"
 * ```
 *
 * @group encoding
 */
export function decodePath(text: string): string {
  return decode(text.replaceAll(/%2f/giu, "%252F"));
}

export function decodeQueryValue<const S extends string>(text: S): DecodeQueryResult<S>;
export function decodeQueryValue(text: string): string;
/**
 * Decodes a query value. `+` is a space.
 *
 * @example
 *
 * ```js
 * decodeQueryValue("a+b%26c"); // "a b&c"
 * ```
 *
 * @group encoding
 */
export function decodeQueryValue(text: string): string {
  return decode(text.replaceAll("+", " "));
}

export function decodeQueryKey<const S extends string>(text: S): DecodeQueryResult<S>;
export function decodeQueryKey(text: string): string;
/**
 * Decodes a query key. Keys and values have the same encoding.
 *
 * @example
 *
 * ```js
 * decodeQueryKey("a+b"); // "a b"
 * ```
 *
 * @group encoding
 */
export function decodeQueryKey(text: string): string {
  return decodeQueryValue(text);
}

/** The longest domain name. A longer label is no domain, and Punycode would take quadratic time. */
const MAX_LABEL_LENGTH = 255;

const encodeLabel = (label: string): string => {
  if (/^\p{ASCII}*$/u.test(label)) {
    return label;
  }

  return label.length > MAX_LABEL_LENGTH
    ? encodeURIComponent(label)
    : `xn--${Punycode.encodePunycode(label)}`;
};

export function encodeHost(): "";
export function encodeHost<const S extends string>(name: S): EncodeHostResult<S>;
export function encodeHost(name?: string): string;
/**
 * Encodes a host as browsers write it: lower case, with Punycode for text that is not ASCII. A
 * character that would end the host early, such as `/` or `@`, is percent-encoded.
 *
 * @example
 *
 * ```js
 * encodeHost("Müller.de"); // "xn--mller-kva.de"
 * encodeHost("evil.com/path"); // "evil.com%2Fpath"
 * ```
 *
 * @group encoding
 */
export function encodeHost(name = ""): string {
  const labels = name
    .toWellFormed()
    // These become `%`, which must not start an escape.
    .replaceAll(/[\uFE6A\uFF05]/gu, "%25")
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFC")
    // Domain names ignore invisible characters, except the two joiners.
    .replaceAll(/[\p{Default_Ignorable_Code_Point}--[\u200C\u200D]]/gv, "")
    .split(/[.\u3002]/u);

  return Percent.encodeHostDelimiters(labels.map(encodeLabel).join(".")).replaceAll(
    /%[\da-f]{2}/gu,
    (triplet) => triplet.toUpperCase()
  );
}
