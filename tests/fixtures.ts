import { Array, Option, Schema, String, pipe } from "effect";

import type { ParsedURL } from "../src";
import toAsciiJson from "./fixture/toascii.json" with { type: "json" };
import urlTestDataJson from "./fixture/urltestdata.json" with { type: "json" };

/** A `urltestdata.json` case that must parse. */
const UrlCase = Schema.Struct({
  hash: Schema.String,
  host: Schema.String,
  input: Schema.String,
  pathname: Schema.String,
  protocol: Schema.String,
  search: Schema.String,
});

/** The same case as `parseURL` reports it. Every web URL has a host, and `file:///x` has an empty one. */
export const expectedOf = (urlCase: typeof UrlCase.Type): Omit<ParsedURL, "auth"> => ({
  hash: urlCase.hash,
  host: Option.some(urlCase.host),
  pathname: urlCase.pathname,
  protocol: Option.liftPredicate(urlCase.protocol, String.isNonEmpty),
  search: urlCase.search,
});

/** A `toascii.json` case that must convert. */
const ToAsciiCase = Schema.Struct({ input: Schema.String, output: Schema.String });

// Both files mix cases with comment strings and expected failures, which these schemas reject.
export const urlCases = pipe(urlTestDataJson, Array.filter(Schema.is(UrlCase)));

export const toAsciiCases = pipe(toAsciiJson, Array.filter(Schema.is(ToAsciiCase)));
