/** What may not appear in a host. `:`, `[` and `]` stay, because a host can carry a port or be IPv6. */
const HOST_DELIMITERS_RE = /[\0-\u0020"#/<>?@\\^`|\u007F]/gu;

/** The percent-encoded form of one ASCII character, also of those that `encodeURIComponent` keeps. */
export const percentEncode = (character: string): string =>
  `%${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(2, "0")}`;

/** Keeps a host from ending early: `evil.com/p` becomes `evil.com%2Fp`. */
export const encodeHostDelimiters = (host: string): string =>
  host.replaceAll(HOST_DELIMITERS_RE, percentEncode);
