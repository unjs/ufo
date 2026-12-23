import { Option } from "effect";

import * as Split from "../_split";
import * as Parse from "../parse";
import type { ParsedURL } from "../schema";
import type { JoinURLOptions } from "./protocol";
import * as Protocol from "./protocol";

/** Parses, replaces some parts, and writes the URL back. */
export const modifyParsedURL = (
  input: string,
  update: (parsed: ParsedURL) => Partial<ParsedURL>
): string => {
  const parsed = Parse.parseURL(input);

  // A script URL is one opaque text: a `?` or `#` in it belongs to the script.
  return Option.exists(parsed.protocol, Protocol.isScriptProtocol)
    ? input
    : Parse.stringifyParsedURL({ ...parsed, ...update(parsed) });
};

/** Keeps a leading `//` only when the base had a host, or the caller asked for it. */
export const normalizeProtocolRelative = (
  result: string,
  base: string,
  options?: JoinURLOptions
): string =>
  options?.allowProtocolRelative === true || Protocol.hasProtocol(base, { acceptRelative: true })
    ? result
    : Split.collapseLeadingSlashes(result);
