/**
 * The one place that decides where a URL's scheme and authority are. It follows the WHATWG URL
 * Standard, because an answer that differs from the browser's is a security bug: the host a caller
 * checks is then not the host the browser contacts.
 */

/** Web schemes: the ones that always have a host, so extra slashes before it are skipped. */
export const WEB_SCHEMES = ["ftp", "http", "https", "ws", "wss"] as const;

const WEB_PROTOCOLS: ReadonlySet<string> = new Set(WEB_SCHEMES.map((scheme) => `${scheme}:`));

/** A scheme has at least two characters, so that the Windows path `C:/x` stays a path. */
const SCHEME_RE = /^[a-z][a-z\d+.-]+:/iu;

const LEADING_SLASHES_RE = /^[/\\]{2,}/u;

export interface UrlParts {
  /** Everything between `//` and the path, or `undefined` when the URL has no `//`. */
  readonly authority: string | undefined;
  /** Lower case with its colon, or `""`. */
  readonly protocol: string;
  /** The path, query and fragment. */
  readonly rest: string;
}

/** `[before, from the first match on]`. The second part is empty when nothing matches. */
export const splitAt = (text: string, mark: RegExp): readonly [before: string, from: string] => {
  const at = text.search(mark);

  return at === -1 ? [text, ""] : [text.slice(0, at), text.slice(at)];
};

/** Up to a space, browsers skip these characters at both ends of a URL. */
const isNoise = (character: string): boolean => character <= " ";

/** Removes what a browser removes first: tabs and newlines anywhere, controls and spaces at the ends. */
export const stripNoise = (input: string): string => {
  const text = input.replaceAll(/[\t\n\r]/gu, "");
  let start = 0;
  let end = text.length;

  // A regex for the end would take quadratic time on a long run of spaces inside the text.
  while (start < end && isNoise(text.charAt(start))) {
    start += 1;
  }

  while (end > start && isNoise(text.charAt(end - 1))) {
    end -= 1;
  }

  return text.slice(start, end);
};

/** The scheme of noise-free text as it is written, with its colon, or `""`. */
export const schemeOf = (text: string): string => SCHEME_RE.exec(text)?.[0] ?? "";

/**
 * How many slashes open the authority, or 0. Browsers skip every extra slash after a web scheme or
 * at the start of a relative URL, so `http:///a.com` and `///a.com` both name the host `a.com`.
 */
export const countAuthoritySlashes = (protocol: string, afterScheme: string): number => {
  if (protocol === "") {
    return /^[/\\]{2,}(?=[^/\\?#])/u.exec(afterScheme)?.[0].length ?? 0;
  }

  if (WEB_PROTOCOLS.has(protocol)) {
    const slashes = /^[/\\]{2,}(?=[^/\\])/u.exec(afterScheme)?.[0].length;

    return slashes ?? (afterScheme.startsWith("//") ? 2 : 0);
  }

  return (protocol === "file:" ? /^[/\\]{2}/u : /^\/{2}/u).test(afterScheme) ? 2 : 0;
};

/** `\` means `/` in an authority or a path, and is ordinary data after `?` or `#`. */
const withForwardSlashes = (text: string): string => {
  const [path, suffix] = splitAt(text, /[?#]/u);

  return path.replaceAll("\\", "/") + suffix;
};

const readsBackslashAsSlash = (protocol: string, hasAuthority: boolean): boolean =>
  WEB_PROTOCOLS.has(protocol) || protocol === "file:" || (protocol === "" && hasAuthority);

/** Splits noise-free text. */
export const splitUrl = (text: string): UrlParts => {
  const scheme = schemeOf(text);
  const protocol = scheme.toLowerCase();
  const afterScheme = text.slice(scheme.length);
  const slashes = countAuthoritySlashes(protocol, afterScheme);
  const raw = afterScheme.slice(slashes);
  const body = readsBackslashAsSlash(protocol, slashes > 0) ? withForwardSlashes(raw) : raw;

  if (slashes === 0) {
    return { authority: undefined, protocol, rest: body };
  }

  const [authority, rest] = splitAt(body, /[/?#]/u);

  return { authority, protocol, rest };
};

/**
 * Makes sure a path cannot be read as a host: `//evil.com`, `/\evil.com` and `/<tab>/evil.com` all
 * become `/evil.com`.
 */
export const collapseLeadingSlashes = (path: string): string => {
  const text = stripNoise(path);

  return LEADING_SLASHES_RE.test(text) ? `/${text.replace(LEADING_SLASHES_RE, "")}` : path;
};

/**
 * Makes sure a relative path cannot be read as a host or a scheme: `javascript:x` becomes
 * `./javascript:x`, which RFC 3986 (section 4.2) recommends.
 */
export const asRelativePath = (path: string): string =>
  schemeOf(stripNoise(path)) === "" ? collapseLeadingSlashes(path) : `./${path}`;

/** The path as it is written after an authority, where a missing `/` would extend the host. */
export const withPathSlash = (path: string): string =>
  path === "" || path.startsWith("/") ? path : `/${path}`;

/** `true` where `scheme:///x` would name the host `x`. */
export const needsHost = (protocol: string): boolean =>
  protocol === "" || WEB_PROTOCOLS.has(protocol);
