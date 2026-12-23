import * as Split from "../_split";
import type {
  HasProtocolResult,
  IsScriptProtocol,
  IsSpecialScheme,
  Refine,
  WithProtocol,
  WithoutProtocol,
} from "../_types";
import * as DataLast from "./_data-last";

/** `localhost:80` and `a.com:80` are a host and port, not a scheme (unjs/ufo#237). */
const HOST_PORT_RE =
  /^(?:localhost|[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+):\d+(?:[/?#]|$)/iu;

export interface HasProtocolOptions {
  /** Accept `//host` too. */
  acceptRelative?: boolean;
  /** Require a slash after the scheme, so `data:text/plain` does not count. */
  strict?: boolean;
}

/** Options for `joinURL` and `withBase`. */
export interface JoinURLOptions {
  /** Keep a leading `//` in the result, which makes the first segment a host. */
  allowProtocolRelative?: boolean;
}

export function hasProtocol<
  const S extends string,
  const AcceptRelative extends boolean = false,
  const Strict extends boolean = false,
>(
  input: S,
  options?: { acceptRelative?: AcceptRelative; strict?: Strict }
): HasProtocolResult<S, AcceptRelative, Strict>;
export function hasProtocol(input: string, options?: HasProtocolOptions): boolean;
/**
 * Checks for a protocol.
 *
 * @example
 *
 * ```js
 * hasProtocol("https://example.com"); // true
 * hasProtocol("//example.com"); // false
 * hasProtocol("//example.com", { acceptRelative: true }); // true
 * hasProtocol("data:text/plain", { strict: true }); // false
 * ```
 *
 * @group protocol
 */
export function hasProtocol(
  input: string,
  { acceptRelative = false, strict = false }: HasProtocolOptions = {}
): boolean {
  const text = Split.stripNoise(input);
  const scheme = Split.schemeOf(text);

  if (strict) {
    return scheme !== "" && /^[/\\]/u.test(text.slice(scheme.length));
  }

  return scheme !== "" || (acceptRelative && Split.countAuthoritySlashes("", text) > 0);
}

export function isScriptProtocol<const S extends string>(input: S): IsScriptProtocol<S>;
export function isScriptProtocol(input?: string): boolean;
/**
 * Checks for a protocol that can run code: `javascript:`, `data:`, `blob:` or `vbscript:`. It accepts
 * a protocol or a whole URL, and sees through the characters that browsers skip.
 *
 * @example
 *
 * ```js
 * isScriptProtocol("javascript:alert(1)"); // true
 * isScriptProtocol("java\tscript:"); // true
 * isScriptProtocol("https://example.com"); // false
 * ```
 *
 * @group protocol
 */
export function isScriptProtocol(input = ""): boolean {
  return /^(?:blob|data|javascript|vbscript)(?::|$)/iu.test(Split.stripNoise(input));
}

const changeProtocol = (input: string, protocol: string): string => {
  const text = Split.stripNoise(input);

  if (HOST_PORT_RE.test(text)) {
    return protocol + text;
  }

  const scheme = Split.schemeOf(text);
  const afterScheme = text.slice(scheme.length);
  const slashes = Split.countAuthoritySlashes(scheme.toLowerCase(), afterScheme);

  return protocol + afterScheme.slice(slashes);
};

export function withProtocol<const P extends string>(
  protocol: P
): <const S extends string>(input: S) => Refine<S, WithProtocol<S, P>>;
export function withProtocol<const S extends string, const P extends string>(
  input: S,
  protocol: P
): Refine<S, WithProtocol<S, P>>;
export function withProtocol(input: string, protocol: string): string;
/**
 * Adds or replaces the protocol. Write it with its slashes. The input must start with a host: in
 * `https:///path` a browser reads `path` as the host.
 *
 * @example
 *
 * ```js
 * withProtocol("http://example.com", "ftp://"); // "ftp://example.com"
 * withProtocol("localhost:3000", "http://"); // "http://localhost:3000"
 * ```
 *
 * @group protocol
 */
export function withProtocol(
  ...parameters: DataLast.DataLastArguments<string>
): string | ((input: string) => string) {
  return DataLast.applyDataLast(parameters, changeProtocol);
}

export function withHttp<const S extends string>(input: S): Refine<S, WithProtocol<S, "http://">>;
export function withHttp(input: string): string;
/**
 * Adds or replaces the protocol with `http://`.
 *
 * @example
 *
 * ```js
 * withHttp("https://example.com"); // "http://example.com"
 * ```
 *
 * @group protocol
 */
export function withHttp(input: string): string {
  return changeProtocol(input, "http://");
}

export function withHttps<const S extends string>(input: S): Refine<S, WithProtocol<S, "https://">>;
export function withHttps(input: string): string;
/**
 * Adds or replaces the protocol with `https://`.
 *
 * @example
 *
 * ```js
 * withHttps("http://example.com"); // "https://example.com"
 * ```
 *
 * @group protocol
 */
export function withHttps(input: string): string {
  return changeProtocol(input, "https://");
}

export function withoutProtocol<const S extends string>(input: S): Refine<S, WithoutProtocol<S>>;
export function withoutProtocol(input: string): string;
/**
 * Removes the protocol and its slashes. The result starts with the host, so it is not a link.
 *
 * @example
 *
 * ```js
 * withoutProtocol("http://example.com"); // "example.com"
 * ```
 *
 * @group protocol
 */
export function withoutProtocol(input: string): string {
  return Split.collapseLeadingSlashes(changeProtocol(input, ""));
}

/**
 * The schemes that browsers treat specially, for example by reading `\` as `/`. They come from the
 * WHATWG URL Standard.
 *
 * @group protocol
 */
export const SPECIAL_SCHEMES: ReadonlySet<string> = new Set([...Split.WEB_SCHEMES, "file"]);

export function isSpecialScheme<const S extends string>(scheme: S): IsSpecialScheme<S>;
export function isSpecialScheme(scheme?: string): boolean;
/**
 * Checks if a scheme is in `SPECIAL_SCHEMES`. Its colon is optional.
 *
 * @example
 *
 * ```js
 * isSpecialScheme("https:"); // true
 * isSpecialScheme("mailto"); // false
 * ```
 *
 * @group protocol
 */
export function isSpecialScheme(scheme = ""): boolean {
  return SPECIAL_SCHEMES.has(scheme.toLowerCase().replace(/:$/u, ""));
}
