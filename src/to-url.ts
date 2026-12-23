import type { Cause, Result } from "effect";
import { Predicate } from "effect";
import * as Url from "effect/http/Url";

import * as Parse from "./parse";
import type { ParsedURL } from "./schema";

/**
 * Converts to the platform `URL`, through Effect's `Url` module. A relative input needs a `base`.
 *
 * @example
 *
 * ```js
 * toURL("/users?page=1", "https://api.com"); // succeeds with https://api.com/users?page=1
 * toURL("/users"); // fails with IllegalArgumentError
 * ```
 *
 * @group parsing
 */
export const toURL = (
  input: string | ParsedURL,
  base?: string | URL
): Result.Result<URL, Cause.IllegalArgumentError> =>
  Url.fromString(Predicate.isString(input) ? input : Parse.stringifyParsedURL(input), base);
