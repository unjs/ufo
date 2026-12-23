import { Array, Record } from "effect";

import * as Split from "./_split";
import type {
  ParseQueryResult,
  QueryObject,
  QueryValue,
  StringifyQueryItem,
  StringifyQueryResult,
} from "./_types";
import * as Encoding from "./encoding";

export type { QueryObject, QueryValue } from "./_types";

/** A query as `parseQuery` returns it. A repeated key has an array of values. */
export type ParsedQuery = Record<string, string | string[]>;

/** Keys that could reach an object's prototype when the query is merged into another object. */
const DANGEROUS_KEYS: ReadonlySet<string> = new Set(["__proto__", "constructor", "prototype"]);

export function parseQuery<const S extends string>(query: S): ParseQueryResult<S>;
export function parseQuery(query?: string): ParsedQuery;
/**
 * Parses and decodes a query string, with or without its `?`. A repeated key gives an array.
 *
 * The keys `__proto__`, `constructor` and `prototype` are dropped, and the result has no prototype,
 * so a query cannot pollute one. Decode the result with a Schema to get a typed query.
 *
 * @example
 *
 * ```js
 * parseQuery("?foo=bar&tag=a&tag=b"); // { foo: "bar", tag: ["a", "b"] }
 * ```
 *
 * @group query
 */
export function parseQuery(query = ""): ParsedQuery {
  const parsed: ParsedQuery = {};
  Object.setPrototypeOf(parsed, null);

  for (const pair of query.replace(/^\?/u, "").split("&")) {
    const [rawKey, rawValue] = Split.splitAt(pair, /[=]/u);
    const key = Encoding.decodeQueryKey(rawKey);

    if (pair !== "" && !DANGEROUS_KEYS.has(key)) {
      const value = Encoding.decodeQueryValue(rawValue.slice(1));
      const existing = parsed[key];

      if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        parsed[key] = existing === undefined ? value : [existing, value];
      }
    }
  }

  return parsed;
}

const isList = (value: QueryValue | readonly QueryValue[]): value is readonly QueryValue[] =>
  Array.isArray(value);

const encodePair = (key: string, value: QueryValue): string =>
  `${Encoding.encodeQueryKey(key)}=${value === null || value === undefined ? "" : Encoding.encodeQueryValue(value)}`;

export function encodeQueryItem<
  const K extends string,
  const V extends QueryValue | readonly QueryValue[],
>(key: K, value: V): StringifyQueryItem<K, V>;
export function encodeQueryItem(key: string, value: QueryValue | readonly QueryValue[]): string;
/**
 * Encodes one key and its value. An array gives one `key=value` pair for each item, `null` gives an
 * empty value, and `undefined` gives nothing.
 *
 * @example
 *
 * ```js
 * encodeQueryItem("message", "Hello World"); // "message=Hello+World"
 * encodeQueryItem("tag", ["a", "b"]); // "tag=a&tag=b"
 * ```
 *
 * @group query
 */
export function encodeQueryItem(key: string, value: QueryValue | readonly QueryValue[]): string {
  if (value === undefined) {
    return "";
  }

  return isList(value)
    ? value.map((item) => encodePair(key, item)).join("&")
    : encodePair(key, value);
}

export function stringifyQuery<const T extends QueryObject>(query: T): StringifyQueryResult<T>;
export function stringifyQuery(query: QueryObject): string;
/**
 * Writes an object as a query string, without a `?`.
 *
 * @example
 *
 * ```js
 * stringifyQuery({ foo: "bar", tag: ["a", "b"], skipped: undefined }); // "foo=bar&tag=a&tag=b"
 * ```
 *
 * @group query
 */
export function stringifyQuery(query: QueryObject): string {
  return Record.toEntries(query)
    .map(([key, value]) => encodeQueryItem(key, value))
    .filter((item) => item !== "")
    .join("&");
}
