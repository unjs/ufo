import { Record } from "effect";

import type {
  FilterQueryResult,
  GetQueryResult,
  Refine,
  WithQueryResult,
  WithoutQuery,
} from "../_types";
import * as Parse from "../parse";
import type { ParsedQuery, QueryObject } from "../query";
import * as Query from "../query";
import * as DataLast from "./_data-last";
import * as Modify from "./_modify";

type QueryPredicate = (key: string, value: string | string[]) => boolean;

const changeQuery = (input: string, query: QueryObject): string =>
  Modify.modifyParsedURL(input, ({ search }) => ({
    search: Query.stringifyQuery({ ...Query.parseQuery(search), ...query }),
  }));

export function withQuery<const Q extends QueryObject>(
  query: Q
): <const Input extends string>(input: Input) => WithQueryResult<Input, Q>;
export function withQuery<const Input extends string, const Q extends QueryObject>(
  input: Input,
  query: Q
): WithQueryResult<Input, Q>;
export function withQuery(input: string, query: QueryObject): string;
/**
 * Adds or replaces query parameters. `undefined` removes one.
 *
 * @example
 *
 * ```js
 * withQuery("/foo?page=1", { token: "secret" }); // "/foo?page=1&token=secret"
 * withQuery("/foo?page=1", { page: undefined }); // "/foo"
 * ```
 *
 * @group query
 */
export function withQuery(
  ...parameters: DataLast.DataLastArguments<QueryObject>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, changeQuery);
}

const keepQuery = (input: string, predicate: QueryPredicate): string =>
  input.includes("?")
    ? Modify.modifyParsedURL(input, ({ search }) => ({
        search: Query.stringifyQuery(
          Record.filter(Query.parseQuery(search), (value, key) => predicate(key, value))
        ),
      }))
    : input;

export function filterQuery(
  predicate: QueryPredicate
): <const S extends string>(input: S) => FilterQueryResult<S>;
export function filterQuery<const S extends string>(
  input: S,
  predicate: QueryPredicate
): FilterQueryResult<S>;
export function filterQuery(input: string, predicate: QueryPredicate): string;
/**
 * Keeps only the query parameters for which the predicate returns `true`.
 *
 * @example
 *
 * ```js
 * filterQuery("/foo?bar=1&baz=2", (key) => key !== "bar"); // "/foo?baz=2"
 * ```
 *
 * @group query
 */
export function filterQuery(
  ...parameters: DataLast.DataLastArguments<QueryPredicate>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, keepQuery);
}

export function getQuery<const S extends string>(input: S): GetQueryResult<S>;
export function getQuery(input: string): ParsedQuery;
/**
 * Parses the query of a URL. See `parseQuery` for the rules.
 *
 * @example
 *
 * ```js
 * getQuery("http://foo.com/foo?test=123&unicode=%E5%A5%BD"); // { test: "123", unicode: "好" }
 * ```
 *
 * @group query
 */
export function getQuery(input: string): ParsedQuery {
  return Query.parseQuery(Parse.parseURL(input).search);
}

export function withoutQuery<const S extends string>(input: S): Refine<S, WithoutQuery<S>>;
export function withoutQuery(input: string): string;
/**
 * Removes the query. The path and fragment stay.
 *
 * @example
 *
 * ```js
 * withoutQuery("https://a.com/b?x=1#h"); // "https://a.com/b#h"
 * ```
 *
 * @group query
 */
export function withoutQuery(input: string): string {
  const { hash, pathname } = Parse.parsePath(input);

  return pathname + hash;
}
