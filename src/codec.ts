import { Schema, SchemaTransformation } from "effect";

import * as Parse from "./parse";
import * as SchemaModule from "./schema";

/**
 * Codec between a URL string and a `ParsedURL`. Decoding never fails; encoding writes the
 * normalised spelling, so `HTTP://a.com` comes back as `http://a.com`.
 *
 * @example
 *
 * ```js
 * Schema.decodeSync(ParsedURLFromString)("http://foo.com/bar").pathname; // "/bar"
 * ```
 *
 * @group schemas
 */
export const ParsedURLFromString = Schema.String.pipe(
  Schema.decodeTo(
    SchemaModule.ParsedURL,
    SchemaTransformation.transform({
      decode: (input: string): SchemaModule.ParsedURL => Parse.parseURL(input),
      encode: (parsed: SchemaModule.ParsedURL): string => Parse.stringifyParsedURL(parsed),
    })
  )
);
