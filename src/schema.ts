import { Schema } from "effect";

/**
 * The three parts of a path: `pathname`, `search` with its `?`, and `hash` with its `#`.
 * A missing part is the empty string.
 *
 * @group schemas
 */
export const ParsedPath = Schema.Struct({
  hash: Schema.String,
  pathname: Schema.String,
  search: Schema.String,
});

export type ParsedPath = typeof ParsedPath.Type;

/**
 * A parsed URL. `host` is `Some` exactly when the authority is written back out, so `//a.com` has
 * a host and no protocol, and `mailto:a@b` has a protocol and no host.
 *
 * @group schemas
 */
export const ParsedURL = Schema.Struct({
  ...ParsedPath.fields,
  auth: Schema.Option(Schema.String),
  host: Schema.Option(Schema.String),
  protocol: Schema.Option(Schema.String),
});

export type ParsedURL = typeof ParsedURL.Type;

/**
 * Decoded userinfo.
 *
 * @group schemas
 */
export const ParsedAuth = Schema.Struct({
  password: Schema.String,
  username: Schema.String,
});

export type ParsedAuth = typeof ParsedAuth.Type;

/**
 * A host split into its name and optional port. IPv6 names keep their brackets.
 *
 * @group schemas
 */
export const ParsedHost = Schema.Struct({
  hostname: Schema.String,
  port: Schema.Option(Schema.String),
});

export type ParsedHost = typeof ParsedHost.Type;

/**
 * A TCP port: an integer from 1 to 65535.
 *
 * @group schemas
 */
export const Port = Schema.Int.check(Schema.isBetween({ maximum: 65_535, minimum: 1 }));

export type Port = typeof Port.Type;
