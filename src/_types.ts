/**
 * The types that compute the exact result of a call with constant arguments. Each one mirrors a
 * runtime function and says which. The rule for all of them (ADR 0001, section 15): a constant type
 * equals the runtime value, or the type is wide. Wide is allowed, wrong is not.
 */

import type { Option, Result, Types } from "effect";

import type { WEB_SCHEMES } from "./_split";
import type { InvalidDelimiters, InvalidPort, MissingPathParameter, PathTraversal } from "./errors";
import type { ParsedAuth, ParsedHost, ParsedURL } from "./schema";

/** What JSON can hold. `undefined` is left out of an object, as `JSON.stringify` does. */
type JsonValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/** One query value. A nested array or object is written as JSON, which has no `bigint`. */
export type QueryValue = JsonValue | bigint;

/** A query as `stringifyQuery` takes it. An array gives a repeated key. */
export type QueryObject = Readonly<Record<string, QueryValue | readonly QueryValue[]>>;

/** `true` for a constant string or a union of them, `false` for `string` and for a template with a hole. */
export type IsStringLiteral<S> = [S] extends [string]
  ? true extends HasHole<S>
    ? false
    : true
  : false;

/**
 * `true` for `string`, and for a template with an unknown part (`/a/${string}`). `Record` turns
 * those into an index signature, which `{}` satisfies; a constant becomes a required key.
 */
type HasHole<S> = S extends string
  ? Record<never, never> extends Record<S, 1>
    ? true
    : false
  : never;

type IsWide<S extends string> = true extends HasHole<S> ? true : false;

/** `Computed` when `S` is a constant, otherwise `Base`. */
export type Refine<S extends string, Computed, Base = string> =
  IsStringLiteral<S> extends true ? Computed : Base;

/** `true` when every element of the tuple is a constant. */
type AllStringLiteral<T extends readonly unknown[]> = T extends readonly [infer Head, ...infer Rest]
  ? IsStringLiteral<Head> extends true
    ? AllStringLiteral<Rest>
    : false
  : T extends readonly []
    ? true
    : false;

/** Each combination of the members, so that a tuple of unions becomes a union of constant tuples. */
type EachTuple<T extends readonly string[]> = T extends readonly [
  infer Head extends string,
  ...infer Tail extends readonly string[],
]
  ? Head extends unknown
    ? EachTuple<Tail> extends infer Rest
      ? Rest extends readonly string[]
        ? [Head, ...Rest]
        : never
      : never
    : never
  : T extends readonly []
    ? []
    : T;

/** `string` for a union of constants, which cannot be told apart later. */
type SingleText<T extends string> = [T] extends [UnionToIntersection<T>] ? T : string;

type UnionToIntersection<U> = (U extends unknown ? (x: U) => void : never) extends (
  x: infer I
) => void
  ? I
  : never;

type LastOf<T> =
  UnionToIntersection<T extends unknown ? () => T : never> extends () => infer R ? R : never;

/** The members of a union as a tuple. The order is not reliable. */
type UnionToTuple<T, L = LastOf<T>> = [T] extends [never]
  ? []
  : [...UnionToTuple<Exclude<T, L>>, L & T];

/** Ensure a single leading slash. */
export type WithLeadingSlash<S extends string> = S extends `/${string}` ? S : CollapsePath<`/${S}`>;

/** Remove one leading slash (empty result becomes `/`). */
export type WithoutLeadingSlash<S extends string> = S extends `/${infer R}`
  ? R extends ""
    ? "/"
    : R
  : S extends ""
    ? "/"
    : S;

/** Ensure a single trailing slash. */
export type WithTrailingSlash<S extends string> = S extends `${string}/` ? S : `${S}/`;

/** Remove one trailing slash (empty result becomes `/`). */
export type WithoutTrailingSlash<S extends string> = S extends `${infer R}/`
  ? R extends ""
    ? "/"
    : R
  : S extends ""
    ? "/"
    : S;

export type HasLeadingSlash<S extends string> = Refine<
  S,
  S extends `/${string}` ? true : false,
  boolean
>;

export type HasTrailingSlash<S extends string> = Refine<
  S,
  S extends `${string}/` ? true : false,
  boolean
>;

/** `[path, query and fragment]` when the slash belongs to the path, else the whole text as the path. */
type SplitSlashPath<
  S extends string,
  RespectQueryAndFragment extends boolean,
> = RespectQueryAndFragment extends true ? SplitAtQueryOrHash<S> : [S, ""];

/** The second argument must be known, because it changes where the slash is looked for. */
type RefineSlash<
  S extends string,
  RespectQueryAndFragment extends boolean,
  Computed,
  Base = string,
> = boolean extends RespectQueryAndFragment ? Base : Refine<S, Computed, Base>;

export type HasTrailingSlashResult<
  S extends string,
  RespectQueryAndFragment extends boolean,
> = S extends unknown
  ? RefineSlash<
      S,
      RespectQueryAndFragment,
      HasTrailingSlash<SplitSlashPath<S, RespectQueryAndFragment>[0]>,
      boolean
    >
  : never;

export type WithoutTrailingSlashResult<
  S extends string,
  RespectQueryAndFragment extends boolean,
> = S extends unknown
  ? RefineSlash<
      S,
      RespectQueryAndFragment,
      S extends ""
        ? "/"
        : SplitSlashPath<S, RespectQueryAndFragment> extends [
              infer Path extends string,
              infer Suffix extends string,
            ]
          ? Path extends ""
            ? S
            : `${WithoutTrailingSlash<Path>}${Suffix}`
          : string
    >
  : never;

export type WithTrailingSlashResult<
  S extends string,
  RespectQueryAndFragment extends boolean,
> = S extends unknown
  ? RefineSlash<
      S,
      RespectQueryAndFragment,
      SplitSlashPath<S, RespectQueryAndFragment> extends [
        infer Path extends string,
        infer Suffix extends string,
      ]
        ? [Path, Suffix] extends ["", `#${string}`]
          ? S
          : `${WithTrailingSlash<Path>}${Suffix}`
        : string
    >
  : never;

export type IsRelative<S extends string> = Refine<
  S,
  S extends `./${string}` | `../${string}` ? true : false,
  boolean
>;

/**
 * What `withProtocol` keeps: everything after the scheme and its slashes. `localhost:80` is a host
 * and port, not a scheme, so it stays.
 */
type StripLeadingProtocol<S extends string> = S extends unknown
  ? SplitScheme<StripParseNoise<S>> extends [infer Scheme extends string, infer Rest extends string]
    ? IsHostAndPort<Scheme, Rest> extends true
      ? `${Scheme}:${Rest}`
      : AfterAuthoritySlashes<ProtocolOf<Scheme>, Rest> extends infer After extends string
        ? After
        : Rest
    : never
  : never;

/** Mirrors `HOST_PORT_RE`: a dotted name or `localhost`, then digits up to the end or a path. */
type IsHostAndPort<Name extends string, AfterColon extends string> =
  IsAllDigits<SplitHostPath<AfterColon>[0]> extends true
    ? Lowercase<Name> extends "localhost"
      ? true
      : Name extends
            | `${string}+${string}`
            | `${string}..${string}`
            | `${string}.-${string}`
            | `${string}-.${string}`
            | `${string}${"." | "-"}`
        ? false
        : Name extends `${string}.${string}`
          ? true
          : false
    : false;

/** Replace the protocol of `S` with `P`. */
export type WithProtocol<S extends string, P extends string> = `${P}${StripLeadingProtocol<S>}`;

/** Mirrors `withoutProtocol`. */
export type WithoutProtocol<S extends string> = S extends unknown
  ? CollapsePath<StripLeadingProtocol<S>>
  : never;

export type WithoutFragment<S extends string> = S extends `${infer Before}#${string}` ? Before : S;

/**
 * Parses `S`, replaces the given parts, and writes the URL back, as `modifyParsedURL` does. Every
 * function that changes one part goes through here, so there is one model of a URL. A script URL is
 * one opaque text and never changes.
 */
type EditURL<S extends string, Changes> =
  ParseURLState<S> extends infer State
    ? State extends { protocol: `${ScriptSchemeName}:` }
      ? S
      : StringifyURLState<Omit<State, keyof Changes> & Changes>
    : string;

/** The host of a parsed literal, or `""` when it has none. */
type HostOf<S extends string> =
  ParseURLState<S> extends { host: infer Host extends string } ? Host : string;

type HasAuthority<S extends string> =
  ParseURLState<S> extends { hasAuthority: infer Has extends boolean } ? Has : boolean;

/** A `?` after `#` belongs to the fragment, so the query is looked for before it. */
export type WithoutQuery<S extends string> = S extends unknown
  ? WithoutFragment<S> extends infer Before extends string
    ? S extends `${Before}${infer Fragment}`
      ? Before extends `${infer Path}?${string}`
        ? `${Path}${Fragment}`
        : S
      : S
    : S
  : never;

/** The fragment may be given with or without its `#`. */
export type WithFragment<Input extends string, Hash extends string> =
  WithoutHashSign<Hash> extends infer Text extends string
    ? Text extends ""
      ? WithoutFragment<Input>
      : EncodeHashResult<Text> extends infer Encoded extends string
        ? string extends Encoded
          ? string
          : `${WithoutFragment<Input>}#${Encoded}`
        : string
    : string;

type WithoutHashSign<Hash extends string> = Hash extends `#${infer Text}` ? Text : Hash;

/** Remove the protocol and authority, keeping pathname + search + hash. */
export type WithoutHost<Input extends string> = Input extends unknown
  ? ParseURLState<Input> extends infer State extends ParsedURLState
    ? StringifyURLState<{
        auth: "";
        hasAuthority: false;
        hash: State["hash"];
        host: "";
        pathname: State["pathname"] extends "" ? "/" : AsRelativePath<State["pathname"]>;
        protocol: "";
        search: State["search"];
      }>
    : string
  : never;

type LowerAlpha =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e"
  | "f"
  | "g"
  | "h"
  | "i"
  | "j"
  | "k"
  | "l"
  | "m"
  | "n"
  | "o"
  | "p"
  | "q"
  | "r"
  | "s"
  | "t"
  | "u"
  | "v"
  | "w"
  | "x"
  | "y"
  | "z";

type UpperAlpha = Uppercase<LowerAlpha>;

type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

/** The encoded text of one value, or `string` when it is not a constant. */
type QueryValueText<V> = V extends null | undefined
  ? ""
  : V extends string
    ? EncodeQueryResult<V>
    : V extends boolean | bigint
      ? `${V}`
      : V extends number
        ? number extends V
          ? string
          : EncodeQueryResult<`${V}`>
        : string;

/** Mirrors `encodePair`. A union of values gives a union of pairs. */
type StringifyPair<K extends string, V> =
  EncodeQueryResult<K> extends infer Key extends string
    ? QueryValueText<V> extends infer Text extends string
      ? true extends IsWide<Key> | IsWide<Text>
        ? string
        : `${Key}=${Text}`
      : string
    : string;

/** Prepend `Part` to `Rest`, dropping the entry when `Part` is `""`. */
type AddQueryPart<Part extends string, Rest extends readonly string[]> = Part extends ""
  ? Rest
  : [Part, ...Rest];

/** The pairs of an array, joined with `&`. An array of unknown length is `string`. */
type StringifyQueryArrayItems<
  K extends string,
  V extends readonly unknown[],
  Acc extends string = "",
> = number extends V["length"]
  ? string
  : V extends readonly [infer Head, ...infer Tail]
    ? StringifyPair<K, Head> extends infer Part extends string
      ? string extends Part
        ? string
        : StringifyQueryArrayItems<
            K,
            Tail extends readonly unknown[] ? Tail : [],
            Acc extends "" ? Part : `${Acc}&${Part}`
          >
      : string
    : Acc;

/** Mirrors `encodeQueryItem`. */
export type StringifyQueryItem<K extends string, V> = V extends undefined
  ? ""
  : V extends readonly unknown[]
    ? StringifyQueryArrayItems<K, V>
    : StringifyPair<K, V>;

type QueryParts<
  T,
  Keys extends readonly unknown[] = UnionToTuple<keyof T>,
> = Keys extends readonly [infer K, ...infer Rest]
  ? K extends keyof T & string
    ? StringifyQueryItem<K, T[K]> extends infer Part extends string
      ? AddQueryPart<Part, Rest extends readonly unknown[] ? QueryParts<T, Rest> : []>
      : QueryParts<T, Rest extends readonly unknown[] ? Rest : []>
    : QueryParts<T, Rest extends readonly unknown[] ? Rest : []>
  : [];

/**
 * Exact for at most one part. With two or more the type is `string`, because an object type does not
 * tell the order of its keys.
 */
type StringifyQuery<T> =
  QueryParts<T> extends infer Parts extends readonly string[]
    ? true extends (Parts extends readonly [string, string, ...unknown[]] ? true : false)
      ? string
      : Parts extends readonly []
        ? ""
        : Parts[0]
    : string;

/** Mirrors `stringifyQuery`. */
export type StringifyQueryResult<T> = T extends unknown
  ? IsStringLiteral<keyof T & string> extends true
    ? StringifyQuery<T>
    : string
  : never;

/** Result of `withQuery(input, query)`. See {@link SetQuery} for when it is exact. */
export type WithQueryResult<Input extends string, Q> = Input extends unknown
  ? Q extends unknown
    ? IsStringLiteral<Input> extends true
      ? ParseURLState<Input> extends { search: infer Search extends string }
        ? EditURL<Input, { search: WriteSearch<SetQuery<ReadSearch<Search>, Q>> }>
        : string
      : string
    : never
  : never;

/** One query entry: the key, and its encoded `key=value` text. The text is `""` for a dropped one. */
type QueryEntry = readonly [key: string, text: string];

/** Query entries in order. `"Unknown"` when a literal cannot be exact. */
type QueryEntries = readonly QueryEntry[] | "Unknown";

/**
 * Reads a literal search string. A tuple keeps the order that an object type loses. Integer keys
 * are `"Unknown"`, because a JavaScript object moves them to the front.
 */
type ReadSearch<Search extends string> =
  StripSearchPrefix<Search> extends infer Body extends string
    ? IsWide<Body> extends true
      ? "Unknown"
      : IsUnmodeledQuery<Body> extends true
        ? "Unknown"
        : ReadEntries<Body>
    : "Unknown";

type ReadEntries<Body extends string, Entries extends readonly QueryEntry[] = []> = Body extends ""
  ? Entries
  : Body extends `${infer Pair}&${infer Rest}`
    ? ReadEntry<Pair> extends infer Entry extends QueryEntry
      ? ReadEntries<Rest, [...Entries, Entry]>
      : "Unknown"
    : ReadEntry<Body> extends infer Entry extends QueryEntry
      ? [...Entries, Entry]
      : "Unknown";

type ReadEntry<Pair extends string> =
  PairKey<Pair> extends infer Key extends string
    ? Key extends `${number}`
      ? "Unknown"
      : [Key, `${EncodeQueryResult<Key>}=${EncodeQueryResult<PairValue<Pair>>}`]
    : "Unknown";

/** Replaces the entry with the same key in place, or appends, as an object spread does. */
type SetEntry<
  Entries extends readonly QueryEntry[],
  Entry extends QueryEntry,
  Before extends readonly QueryEntry[] = [],
> = Entries extends readonly [
  infer Head extends QueryEntry,
  ...infer Tail extends readonly QueryEntry[],
]
  ? Head[0] extends Entry[0]
    ? [...Before, Entry, ...Tail]
    : SetEntry<Tail, Entry, [...Before, Head]>
  : [...Before, Entry];

type MergeEntries<Base extends QueryEntries, Next extends QueryEntries> = Base extends "Unknown"
  ? "Unknown"
  : Next extends readonly [
        infer Head extends QueryEntry,
        ...infer Tail extends readonly QueryEntry[],
      ]
    ? Base extends readonly QueryEntry[]
      ? MergeEntries<SetEntry<Base, Head>, Tail>
      : "Unknown"
    : Next extends "Unknown"
      ? "Unknown"
      : Base;

/**
 * Applies a query object. Exact for an object with no key or one required key; with more keys their
 * order is not visible to the type system.
 */
type SetQuery<Entries extends QueryEntries, Q> = [keyof Q] extends [never]
  ? Entries
  : UnionToTuple<keyof Q> extends readonly [infer Key extends keyof Q & string]
    ? string extends Key
      ? "Unknown"
      : Key extends `${number}`
        ? "Unknown"
        : Record<never, never> extends Pick<Q, Key>
          ? "Unknown"
          : MergeEntries<Entries, [[Key, StringifyQueryItem<Key, Q[Key]>]]>
    : "Unknown";

/** `?a=1&b=2`, or `""` when nothing is left. */
type WriteSearch<Entries extends QueryEntries> = Entries extends readonly QueryEntry[]
  ? WriteEntries<Entries> extends infer Text extends string
    ? IsWide<Text> extends true
      ? string
      : Text extends ""
        ? ""
        : `?${Text}`
    : string
  : string;

type WriteEntries<
  Entries extends readonly QueryEntry[],
  Text extends string = "",
> = Entries extends readonly [
  infer Head extends QueryEntry,
  ...infer Tail extends readonly QueryEntry[],
]
  ? WriteEntries<Tail, AppendEntry<Text, Head[1]>>
  : Text;

type AppendEntry<Text extends string, Item extends string> = Item extends ""
  ? Text
  : Text extends ""
    ? Item
    : `${Text}&${Item}`;

/** Without a `?` the predicate is never called. With one, its answer is not known. */
export type FilterQueryResult<S extends string> = Refine<
  S,
  S extends `${string}?${string}` ? string : S
>;

type StripJoinLeadingSlash<S extends string> = S extends `./${infer R}`
  ? R
  : S extends `/${infer R}`
    ? R
    : S;

/** The segments for which `isNonEmptyURL` holds. */
type NonEmptyURLs<T extends readonly string[]> = T extends readonly [
  infer Head extends string,
  ...infer Rest extends readonly string[],
]
  ? Head extends "" | "/"
    ? NonEmptyURLs<Rest>
    : [Head, ...NonEmptyURLs<Rest>]
  : [];

type JoinStep<Url extends string, Seg extends string> = Url extends ""
  ? Seg
  : `${WithTrailingSlash<Url>}${StripJoinLeadingSlash<Seg>}`;

type FoldJoin<Url extends string, T extends readonly string[]> = T extends readonly [
  infer Head extends string,
  ...infer Rest extends readonly string[],
]
  ? FoldJoin<JoinStep<Url, Head>, Rest>
  : Url;

/** The literal URL produced by `joinURL(base, ...input)`. */
export type JoinURL<Base extends string, Rest extends readonly string[]> = CollapseLeadingSlashes<
  FoldJoin<Base, NonEmptyURLs<Rest>>,
  Base
>;

/** `normalizeProtocolRelative`: a leading `//` stays only when the base had a protocol or `//`. */
type CollapseLeadingSlashes<Url extends string, Base extends string> =
  HasProtocolLiteral<Base, true, false> extends true ? Url : CollapsePath<Url>;

type SlashLike = "/" | "\\";

/** Strip every leading `/` or `\\`. */
type StripSlashRun<S extends string> = S extends `${SlashLike}${infer Rest}`
  ? StripSlashRun<Rest>
  : S;

/** `collapseLeadingSlashes`: a path that a browser would read as `//host` gets a single slash. */
type CollapsePath<S extends string> =
  StripParseNoise<S> extends `${SlashLike}${SlashLike}${infer Rest}`
    ? `/${StripSlashRun<Rest>}`
    : S;

/** Mirrors `asRelativePath`: a path that a browser would read as `scheme:` starts with `./`. */
type AsRelativePath<S extends string> = SplitScheme<StripParseNoise<S>>[0] extends ""
  ? CollapsePath<S>
  : `./${S}`;

export type JoinURLResult<
  Base extends string,
  Rest extends readonly string[],
> = Base extends unknown ? JoinURLEach<Base, EachTuple<Rest>> : never;

type JoinURLEach<Base extends string, Rest extends readonly string[]> = Rest extends unknown
  ? IsStringLiteral<Base> extends true
    ? AllStringLiteral<Rest> extends true
      ? JoinURL<Base, Rest>
      : Rest extends readonly [...infer Heads extends readonly string[], infer Tail extends string]
        ? [AllStringLiteral<Heads>, HasKnownStart<Tail>] extends [true, true]
          ? JoinURL<Base, Rest>
          : string
        : string
    : string
  : never;

/**
 * `true` for a last segment such as `user/${string}`: whatever fills the hole, the segment is not
 * empty and its leading slash is already decided, so the hole can stay in the result.
 */
type HasKnownStart<Segment extends string> =
  StripJoinLeadingSlash<Segment> extends `${infer First}${string}`
    ? First extends "/" | "\\" | "." | Noise
      ? false
      : IsStringLiteral<First>
    : false;

/** Splits at each `/` that no other `/` follows, so `proxy/https://a.com` keeps its `//`. */
type SplitSegments<
  S extends string,
  Segments extends readonly string[] = [],
  Current extends string = "",
> = S extends `${infer Head}/${infer Rest}`
  ? Rest extends `/${string}`
    ? SplitSegments<Rest, Segments, `${Current}${Head}/`>
    : SplitSegments<Rest, [...Segments, `${Current}${Head}`]>
  : [...Segments, `${Current}${S}`];

type IsDoubleDot<Segment extends string> = Segment extends `..${infer Slashes}`
  ? StripLeadingSlashes<Slashes> extends ""
    ? true
    : false
  : false;

/** The segments left after each `..` removed one, and how many `..` had nothing to remove. */
type ClimbSegments<
  Segments extends readonly string[],
  Kept extends readonly string[] = [],
  Climbs extends string = "",
> = Segments extends readonly [infer Head extends string, ...infer Tail extends readonly string[]]
  ? Head extends "" | "."
    ? ClimbSegments<Tail, Kept, Climbs>
    : IsDoubleDot<Head> extends true
      ? Kept extends readonly [...infer Init extends readonly string[], string]
        ? ClimbSegments<Tail, Init, Climbs>
        : ClimbSegments<Tail, Kept, `${Climbs}../`>
      : ClimbSegments<Tail, [...Kept, Head], Climbs>
  : [Kept, Climbs];

type JoinSegments<
  Segments extends readonly string[],
  Joined extends string = "",
> = Segments extends readonly [infer Head extends string, ...infer Tail extends readonly string[]]
  ? JoinSegments<Tail, Joined extends "" ? Head : `${Joined}/${Head}`>
  : Joined;

type SplitAllSegments<Parts extends readonly string[]> = Parts extends readonly [
  infer Head extends string,
  ...infer Tail extends readonly string[],
]
  ? [...SplitSegments<StripLeadingSlashes<Head>>, ...SplitAllSegments<Tail>]
  : [];

type NonEmptyParts<Parts extends readonly string[]> = Parts extends readonly [
  infer Head extends string,
  ...infer Tail extends readonly string[],
]
  ? Head extends ""
    ? NonEmptyParts<Tail>
    : [Head, ...NonEmptyParts<Tail>]
  : [];

/** `[root, separator, path]`: `..` can remove from the path only. */
type SplitRoot<S extends string> =
  SplitURL<StripParseNoise<S>> extends infer Parts extends UrlPartsType
    ? StripParseNoise<S> extends `${infer Root}${Parts["rest"]}`
      ? [
          Parts["rest"] extends "" ? StripParseNoise<S> : Root,
          Parts["authority"] extends string ? "/" : Parts["rest"] extends `/${string}` ? "/" : "",
          Parts["rest"],
        ]
      : never
    : never;

type EndsWithSlash<Parts extends readonly string[]> = Parts extends readonly [
  ...unknown[],
  `${string}/`,
]
  ? true
  : false;

type JoinRelativeParts<Parts extends readonly string[]> = Parts extends readonly [
  infer First extends string,
  ...infer Others extends readonly string[],
]
  ? SplitRoot<First> extends [
      infer Root extends string,
      infer Separator extends string,
      infer Path extends string,
    ]
    ? ClimbSegments<SplitAllSegments<[Path, ...Others]>> extends [
        infer Kept extends readonly string[],
        infer Climbs extends string,
      ]
      ? JoinRelativeText<
          First,
          Root,
          Separator,
          `${Root}${Separator}` extends "" ? Climbs : "",
          JoinSegments<Kept>
        > extends infer Url extends string
        ? EndsWithSlash<Parts> extends true
          ? Url extends "" | `${string}/`
            ? Url
            : `${Url}/`
          : Url
        : string
      : string
    : string
  : "";

type JoinRelativeText<
  First extends string,
  Root extends string,
  Separator extends string,
  Climbs extends string,
  Joined extends string,
> = First extends `./${string}`
  ? Climbs extends ""
    ? Joined extends `./${string}`
      ? `${Root}${Separator}${Joined}`
      : `${Root}${Separator}./${Joined}`
    : `${Climbs}${Joined}`
  : `${Climbs}${Joined}` extends ""
    ? Root extends ""
      ? Separator
      : Root
    : `${Root}${Separator}${Climbs}${Joined}`;

/** A backslash in the first URL is written back by the runtime in a way that is not modeled. */
type JoinRelativeURLLiteral<Base extends string, Rest extends readonly string[]> =
  NonEmptyParts<[Base, ...Rest]> extends infer Parts extends readonly string[]
    ? Parts extends readonly [`${string}\\${string}`, ...unknown[]]
      ? string
      : JoinRelativeParts<Parts> extends infer Url extends string
        ? HasProtocolLiteral<Parts[0] & string, true, false> extends true
          ? Url
          : AsRelativePath<Url>
        : string
    : string;

export type JoinRelativeURLResult<
  Base extends string,
  Rest extends readonly string[],
> = Base extends unknown ? JoinRelativeURLEach<Base, EachTuple<Rest>> : never;

type JoinRelativeURLEach<Base extends string, Rest extends readonly string[]> = Rest extends unknown
  ? AllStringLiteral<[Base, ...Rest]> extends true
    ? JoinRelativeURLLiteral<Base, Rest>
    : string
  : never;

/** `[path, from the first `?` or `#` on]`. */
type SplitAtQueryOrHash<
  S extends string,
  Path extends string = "",
> = S extends `${infer C}${infer Rest}`
  ? C extends "?" | "#"
    ? [Path, S]
    : SplitAtQueryOrHash<Rest, `${Path}${C}`>
  : [Path, ""];

/** Collapse every run of `//`, `///`, ... to a single `/`. */
type CollapseSlashRuns<S extends string> = S extends `${infer A}//${infer B}`
  ? CollapseSlashRuns<`${A}/${B}`>
  : S;

/** Each `://` stays. */
type CleanDoubleSlashPath<S extends string> = S extends `${infer Head}://${infer Tail}`
  ? `${CollapseSlashRuns<Head>}://${CleanDoubleSlashPath<Tail>}`
  : CollapseSlashRuns<S>;

/** Mirrors `cleanDoubleSlashes`. */
export type CleanDoubleSlashes<S extends string> = Refine<
  S,
  S extends unknown
    ? SplitAtQueryOrHash<S> extends [infer Path extends string, infer Rest extends string]
      ? `${CleanDoubleSlashPath<Path>}${Rest}`
      : string
    : never
>;

/** Strip a leading `?` from a search string, or return as-is. */
type StripSearchPrefix<S extends string> = S extends `?${infer Body}` ? Body : S;

type NormalizeHash<Hash extends string> =
  DecodeResult<Hash> extends infer Text extends string ? EncodeHashResult<Text> : string;

/** A host with an encoded character widens, because only some of them are decoded. */
type NormalizeHost<Host extends string> = Host extends `${string}%${string}`
  ? string
  : EncodeHostResult<Host>;

type IsUserinfoText<S extends string> = S extends `${infer C}${infer Rest}`
  ? C extends LowerAlpha | UpperAlpha | Digit | "-" | "_" | "." | "~"
    ? IsUserinfoText<Rest>
    : false
  : true;

/** Plain userinfo stays; anything that would be encoded again widens. */
type NormalizeAuth<Auth extends string> = Auth extends `${infer Username}:${infer Password}`
  ? [IsUserinfoText<Username>, IsUserinfoText<Password>] extends [true, true]
    ? Auth
    : string
  : IsUserinfoText<Auth> extends true
    ? Auth
    : string;

type IsDotSegment<S extends string> =
  Lowercase<S> extends "." | ".." | "%2e" | "%2e." | ".%2e" | "%2e%2e" ? true : false;

type NormalizeSegment<Segment extends string> =
  IsDotSegment<Segment> extends true
    ? Segment
    : DecodeResult<Segment> extends infer Decoded extends string
      ? EncodeParamResult<Decoded>
      : string;

/** `normalizePath`: one segment at a time, so a `/` is never confused with `%2F`. */
type NormalizePath<
  Path extends string,
  Done extends string = "",
> = Path extends `${infer Head}/${infer Tail}`
  ? NormalizeSegment<Head> extends infer Segment extends string
    ? string extends Segment
      ? string
      : NormalizePath<Tail, `${Done}${Segment}/`>
    : string
  : NormalizeSegment<Path> extends infer Segment extends string
    ? string extends Segment
      ? string
      : `${Done}${Segment}`
    : string;

/** `string` when any part is `string`; otherwise the text, exactly as `stringifyParsedURL` writes it. */
type StringifyURLState<State> = State extends ParsedURLState
  ? true extends
      | IsWide<State["auth"]>
      | IsWide<State["hash"]>
      | IsWide<State["host"]>
      | IsWide<State["pathname"]>
      | IsWide<State["protocol"]>
      | IsWide<State["search"]>
    ? string
    : `${State["protocol"]}${StringifyAuthorityAndPath<State>}${WithPrefix<State["search"], "?">}${WithPrefix<State["hash"], "#">}`
  : string;

type WithPrefix<Text extends string, Prefix extends string> = Text extends "" | `${Prefix}${string}`
  ? Text
  : `${Prefix}${Text}`;

type StringifyAuthorityAndPath<State extends ParsedURLState> =
  WritesAuthority<State> extends true
    ? `//${State["auth"] extends "" ? "" : `${State["auth"]}@`}${State["host"]}${State["pathname"] extends
        | ""
        | `/${string}`
        ? ""
        : "/"}${State["pathname"]}`
    : State["protocol"] extends `${ScriptSchemeName}:`
      ? State["pathname"]
      : CollapsePath<State["pathname"]>;

/** An empty authority is left out where the path would then be read as the host. */
type WritesAuthority<State extends ParsedURLState> = State["auth"] extends ""
  ? State["hasAuthority"] extends true
    ? State["host"] extends ""
      ? State["protocol"] extends ""
        ? false
        : State["protocol"] extends WebProtocol
          ? State["pathname"] extends `${SlashLike}${string}`
            ? false
            : true
          : true
      : true
    : false
  : true;

/** The parts that `normalizeURL` rewrites. */
type NormalizeURLState<State extends ParsedURLState> = Omit<
  State,
  "auth" | "hash" | "host" | "pathname" | "search"
> & {
  auth: NormalizeAuth<State["auth"]>;
  hash: NormalizeHash<State["hash"]>;
  host: NormalizeHost<State["host"]>;
  pathname: NormalizePath<State["pathname"]>;
  search: WriteSearch<ReadSearch<State["search"]>>;
};

type NormalizeURLLiteral<S extends string> = S extends unknown
  ? ParseURLState<S> extends infer State extends ParsedURLState
    ? EditURL<S, NormalizeURLState<State>>
    : string
  : never;

export type NormalizeURL<S extends string> = Refine<S, NormalizeURLLiteral<S>>;

type AppendResolvePath<BasePath extends string, SegPath extends string> = SegPath extends ""
  ? BasePath
  : `${WithTrailingSlash<BasePath>}${WithoutLeadingSlash<SegPath>}`;

/** Mirrors `mergeSearch`. */
type MergeResolveSearch<BaseSearch extends string, SegSearch extends string> = SegSearch extends
  | ""
  | "?"
  ? BaseSearch
  : BaseSearch extends "" | "?"
    ? SegSearch
    : WriteSearch<MergeEntries<ReadSearch<BaseSearch>, ReadSearch<SegSearch>>>;

/** Appends the path, merges the query and replaces the fragment. The host stays that of the base. */
type ResolveState<State, Segment> = State extends {
  pathname: infer BP extends string;
  search: infer BS extends string;
  hash: infer BH extends string;
}
  ? Segment extends {
      pathname: infer SP extends string;
      search: infer SS extends string;
      hash: infer SH extends string;
    }
    ? Omit<State, "pathname" | "search" | "hash"> & {
        pathname: SP extends "" ? BP : AppendResolvePath<BP, SP>;
        search: MergeResolveSearch<BS, SS>;
        hash: SH extends "" | "#" ? BH : SH;
      }
    : ParsedURLState
  : ParsedURLState;

type FoldResolveState<State, Inputs extends readonly string[]> = Inputs extends readonly [
  infer Head extends string,
  ...infer Tail extends readonly string[],
]
  ? ParseURLState<Head> extends infer Seg
    ? Seg extends ParsedURLState
      ? FoldResolveState<ResolveState<State, Seg>, Tail>
      : ParsedURLState
    : ParsedURLState
  : State;

type ResolveURLLiteral<Base extends string, Inputs extends readonly string[]> =
  NonEmptyURLs<Inputs> extends infer Filtered extends readonly string[]
    ? Filtered extends readonly []
      ? Base
      : ParseURLState<Base> extends infer State
        ? State extends ParsedURLState
          ? StringifyURLState<FoldResolveState<State, Filtered>>
          : string
        : string
    : string;

export type ResolveURL<Base extends string, Inputs extends readonly string[]> = Base extends unknown
  ? ResolveURLEach<Base, EachTuple<Inputs>>
  : never;

type ResolveURLEach<Base extends string, Inputs extends readonly string[]> = Inputs extends unknown
  ? AllStringLiteral<[Base, ...Inputs]> extends true
    ? ResolveURLLiteral<Base, Inputs>
    : string
  : never;

type SplitHostPath<S extends string, Host extends string = ""> = S extends `${infer C}${infer Rest}`
  ? C extends "/" | "?" | "#"
    ? [Host, S]
    : SplitHostPath<Rest, `${Host}${C}`>
  : [Host, ""];

/** Mirrors `parsePath`. */
export type ParsePath<S extends string> = S extends `${infer Before}#${infer H}`
  ? ParseSearch<Before> & { hash: `#${H}` }
  : ParseSearch<S> & { hash: "" };

type ParseSearch<S extends string> = S extends `${infer Path}?${infer Q}`
  ? { pathname: Path; search: `?${Q}` }
  : { pathname: S; search: "" };

/** Mirrors `parseURL`, with `Option` for the parts that can be absent. */
export type ParseURL<S extends string> = S extends unknown
  ? IsStringLiteral<S> extends true
    ? PublicParseURL<ParseURLState<S>>
    : ParsedURL
  : never;

type ReplaceAll<
  S extends string,
  From extends string,
  To extends string,
> = S extends `${infer Head}${From}${infer Tail}` ? ReplaceAll<`${Head}${To}${Tail}`, From, To> : S;

/** Mirrors `stripNoise`: tabs and newlines go everywhere, and controls and spaces at both ends. */
type StripParseNoise<S extends string> = StripTrailingNoise<
  StripLeadingNoise<ReplaceAll<ReplaceAll<ReplaceAll<S, "\t", "">, "\n", "">, "\r", "">>
>;

type Noise =
  | "\u0000"
  | "\u0001"
  | "\u0002"
  | "\u0003"
  | "\u0004"
  | "\u0005"
  | "\u0006"
  | "\u0007"
  | "\u0008"
  | "\u0009"
  | "\u000A"
  | "\u000B"
  | "\u000C"
  | "\u000D"
  | "\u000E"
  | "\u000F"
  | "\u0010"
  | "\u0011"
  | "\u0012"
  | "\u0013"
  | "\u0014"
  | "\u0015"
  | "\u0016"
  | "\u0017"
  | "\u0018"
  | "\u0019"
  | "\u001A"
  | "\u001B"
  | "\u001C"
  | "\u001D"
  | "\u001E"
  | "\u001F"
  | "\u0020";

type StripLeadingNoise<S extends string> = S extends `${Noise}${infer Rest}`
  ? StripLeadingNoise<Rest>
  : S;

type StripTrailingNoise<S extends string> = S extends `${infer Rest}${Noise}`
  ? StripTrailingNoise<Rest>
  : S;

type SchemeChar = LowerAlpha | UpperAlpha | Digit | "+" | "-" | ".";

/**
 * Scan the leading `scheme:` off `S`. Returns `[Scheme, Rest]` when `S` begins with a letter and at
 * least one more scheme character before the `:`, else `false`.
 */
type ScanScheme<
  S extends string,
  Acc extends string = "",
  HasTwo extends boolean = false,
> = S extends `${infer C}${infer R}`
  ? C extends ":"
    ? HasTwo extends true
      ? [Acc, R]
      : false
    : Acc extends ""
      ? C extends LowerAlpha | UpperAlpha
        ? ScanScheme<R, C>
        : false
      : C extends SchemeChar
        ? ScanScheme<R, `${Acc}${C}`, true>
        : false
  : false;

/** `[before the last mark, after it]`. The first part is `false` when there is no mark. */
type SplitLast<
  S extends string,
  Mark extends string,
  Before extends string = "",
  Found extends boolean = false,
> = S extends `${infer Head}${Mark}${infer Tail}`
  ? SplitLast<Tail, Mark, Found extends true ? `${Before}${Mark}${Head}` : Head, true>
  : [Found extends true ? Before : false, S];

/** A `file:` path starts at its drive: `/C:/x` is `C:/x`. */
type NormalizeFilePathPrefix<P extends string> = P extends `/${infer Drive}:${infer Rest}`
  ? Drive extends LowerAlpha | UpperAlpha
    ? `${Drive}:${Rest}`
    : P
  : P;

/** Internal flat state. `""` means absent; only {@link PublicParseURL} turns it into `Option`. */
interface ParsedURLState {
  auth: string;
  /** Tells `file:///a`, which has an empty host, from `file:/a`, which has none. */
  hasAuthority: boolean;
  hash: string;
  host: string;
  pathname: string;
  protocol: string;
  search: string;
}

/**
 * `Some` or `None` only when it is certain. A type that includes `""` among others, such as the
 * wide `string` of a template literal, can be either at runtime, so it is `Option`.
 */
type OptionOf<S> = [S] extends [""]
  ? Option.None<never>
  : "" extends S
    ? Option.Option<Exclude<S, "">>
    : Option.Some<S>;

/** The only place where the flat state becomes the public, `Option`-based shape. */
type PublicParseURL<State> = State extends ParsedURLState
  ? {
      readonly auth: OptionOf<State["auth"]>;
      readonly hash: State["hash"];
      readonly host: State["hasAuthority"] extends true
        ? Option.Some<State["host"]>
        : Option.None<never>;
      readonly pathname: State["pathname"];
      readonly protocol: OptionOf<State["protocol"]>;
      readonly search: State["search"];
    }
  : ParsedURL;

type WebProtocol = `${WebSchemeName}:`;

type ProtocolOf<Scheme extends string> = Scheme extends "" ? "" : `${Lowercase<Scheme>}:`;

/** `[scheme as written, everything after its colon]`; the scheme is `""` when there is none. */
type SplitScheme<S extends string> =
  ScanScheme<S> extends [infer Scheme extends string, infer Rest extends string]
    ? [Scheme, Rest]
    : ["", S];

/**
 * What follows the slashes that open an authority, or `false` when there is no authority. Mirrors
 * `countAuthoritySlashes` in `_split.ts`.
 */
type AfterAuthoritySlashes<
  Protocol extends string,
  AfterScheme extends string,
> = Protocol extends ""
  ? AfterScheme extends `${SlashLike}${SlashLike}${infer Rest}`
    ? StripSlashRun<Rest> extends "" | `?${string}` | `#${string}`
      ? false
      : StripSlashRun<Rest>
    : false
  : Protocol extends WebProtocol
    ? AfterScheme extends `${SlashLike}${SlashLike}${infer Rest}`
      ? StripSlashRun<Rest> extends ""
        ? AfterDoubleSlash<AfterScheme>
        : StripSlashRun<Rest>
      : false
    : Protocol extends "file:"
      ? AfterScheme extends `${SlashLike}${SlashLike}${infer Rest}`
        ? Rest
        : false
      : AfterDoubleSlash<AfterScheme>;

type AfterDoubleSlash<AfterScheme extends string> = AfterScheme extends `//${infer Rest}`
  ? Rest
  : false;

/** `\\` means `/` in an authority or a path, and is ordinary data after `?` or `#`. */
type ForwardSlashes<S extends string> =
  SplitAtQueryOrHash<S> extends [infer Path extends string, infer Tail extends string]
    ? `${ReplaceAll<Path, "\\", "/">}${Tail}`
    : string;

interface UrlPartsType {
  authority: string | undefined;
  protocol: string;
  rest: string;
}

/** Mirrors `splitUrl` in `_split.ts`. */
type SplitURL<S extends string> =
  SplitScheme<S> extends [infer Scheme extends string, infer AfterScheme extends string]
    ? AfterAuthoritySlashes<ProtocolOf<Scheme>, AfterScheme> extends infer After
      ? After extends string
        ? SplitHostPath<
            ProtocolOf<Scheme> extends "" | "file:" | WebProtocol ? ForwardSlashes<After> : After
          > extends [infer Authority extends string, infer Rest extends string]
          ? { authority: Authority; protocol: ProtocolOf<Scheme>; rest: Rest }
          : UrlPartsType
        : {
            authority: undefined;
            protocol: ProtocolOf<Scheme>;
            rest: ProtocolOf<Scheme> extends "file:" | WebProtocol
              ? ForwardSlashes<AfterScheme>
              : AfterScheme;
          }
      : UrlPartsType
    : UrlPartsType;

type SplitUserinfo<Authority extends string> =
  SplitLast<Authority, "@"> extends [infer Auth, infer Host extends string]
    ? [Auth extends string ? Auth : "", Host]
    : never;

interface BuildURLState<
  Protocol extends string,
  HasAuthorityPart extends boolean,
  Userinfo extends readonly [string, string],
  Path extends { hash: string; pathname: string; search: string },
> {
  auth: ReplaceAll<Userinfo[0], "@", "%40">;
  hasAuthority: HasAuthorityPart;
  hash: Path["hash"];
  host: Userinfo[1];
  pathname: Path["pathname"];
  protocol: Protocol;
  search: Path["search"];
}

/** Mirrors `parseURL`. Every literal has an exact state; there is no form that it cannot model. */
type ParseURLState<S extends string> =
  SplitScheme<StripParseNoise<S>> extends [
    infer Scheme extends string,
    infer AfterScheme extends string,
  ]
    ? Lowercase<Scheme> extends ScriptSchemeName
      ? BuildURLState<
          ProtocolOf<Scheme>,
          false,
          ["", ""],
          { hash: ""; pathname: AfterScheme; search: "" }
        >
      : SplitURL<StripParseNoise<S>> extends infer Parts extends UrlPartsType
        ? Parts["authority"] extends string
          ? BuildURLState<
              Parts["protocol"],
              true,
              SplitUserinfo<Parts["authority"]>,
              ParsePath<
                Parts["protocol"] extends "file:"
                  ? NormalizeFilePathPrefix<Parts["rest"]>
                  : Parts["rest"]
              >
            >
          : BuildURLState<Parts["protocol"], false, ["", ""], ParsePath<Parts["rest"]>>
        : ParsedURLState
    : ParsedURLState;

/** Last path segment (filename) of a URL literal, or `None`. */
export type ParseFilename<S extends string, Strict extends boolean = false> = S extends unknown
  ? ParseURLState<S> extends { pathname: infer P extends string }
    ? LastSegment<P> extends infer F extends string
      ? "" extends F
        ? OptionOf<F>
        : boolean extends Strict
          ? Option.Option<F>
          : Strict extends true
            ? StrictFilename<F>
            : Option.Some<F>
      : Option.None<never>
    : Option.None<never>
  : never;

/** A dot after the first character, with something behind it. */
type StrictFilename<F extends string> = F extends `${infer _First}${infer Rest}`
  ? Rest extends `${string}.${infer Extension}`
    ? Extension extends ""
      ? Option.None<never>
      : Option.Some<F>
    : Option.None<never>
  : Option.None<never>;

type LastSegment<S extends string> = S extends `${string}/${infer Rest}` ? LastSegment<Rest> : S;

type StripTrailingColon<S extends string> = S extends `${infer Head}:` ? Head : S;

type WebSchemeName = (typeof WEB_SCHEMES)[number];

type SpecialSchemeName = WebSchemeName | "file";

type ScriptSchemeName = "blob" | "data" | "javascript" | "vbscript";

/** Mirrors `isSpecialScheme`. */
export type IsSpecialScheme<S extends string> = Refine<
  S,
  S extends unknown
    ? Lowercase<StripTrailingColon<S>> extends SpecialSchemeName
      ? true
      : false
    : never,
  boolean
>;

/** Mirrors `isScriptProtocol`. */
export type IsScriptProtocol<S extends string> = Refine<
  S,
  S extends unknown
    ? Lowercase<StripParseNoise<S>> extends ScriptSchemeName | `${ScriptSchemeName}:${string}`
      ? true
      : false
    : never,
  boolean
>;

/**
 * The value of an option, or its default when the key is not there. `"Unknown"` when the key is
 * optional, because then the runtime can use either.
 */
type KnownOption<Options, Key extends string, Default> = Options extends unknown
  ? Key extends keyof Options
    ? Record<never, never> extends Pick<Options, Key>
      ? "Unknown"
      : Options[Key]
    : Default
  : never;

/** Every value an option can have, or `never` when the key is not there. */
type OptionValue<Options, Key extends string> = Key extends keyof Options ? Options[Key] : never;

/** A flag that is certainly on or off, else `"Unknown"`. */
type KnownFlag<Options, Key extends string> = [KnownOption<Options, Key, false>] extends [
  infer Flag,
]
  ? [Flag] extends [true]
    ? true
    : [Flag] extends [false]
      ? false
      : "Unknown"
  : never;

// Path parameters: `src/utils/path-parameters.ts`

type PathParameterValue = string | number;

type OnMissing = "Leave" | "Fail" | "Empty";

interface PathParameterOptions {
  delimiters?: readonly [open: string, close: string];
  onMissing?: OnMissing;
}

export type NoOptions = Record<never, never>;

type Whitespace = " " | "\n" | "\t" | "\r";

type Trim<S extends string> = S extends `${Whitespace}${infer Rest}` | `${infer Rest}${Whitespace}`
  ? Trim<Rest>
  : S;

/** `[name, text after the placeholder]`. A name has at least one character, so `{}` is plain text. */
type ScanPathParameter<
  S extends string,
  Name extends string = "",
> = S extends `${infer C}${infer Rest}`
  ? [Name, C] extends [`${infer _First}${string}`, "}"]
    ? [name: Name, rest: Rest]
    : ScanPathParameter<Rest, `${Name}${C}`>
  : false;

type PathParameterText<Value> = Value extends string
  ? EncodeParamResult<Value>
  : Value extends number
    ? number extends Value
      ? string
      : EncodeParamResult<`${Value}`>
    : string;

type ResolvePathParameter<Name extends string, Values, Missing extends OnMissing> =
  Trim<Name> extends infer Key
    ? Key extends keyof Values
      ? PathParameterText<Values[Key]>
      : Missing extends "Empty"
        ? ""
        : Missing extends "Fail"
          ? never
          : `{${Name}}`
    : never;

type ReplacePathParameters<
  S extends string,
  Values,
  Missing extends OnMissing,
  Done extends string = "",
> = S extends `${infer Before}{${infer Rest}`
  ? ScanPathParameter<Rest> extends [infer Name extends string, infer Tail extends string]
    ? ResolvePathParameter<Name, Values, Missing> extends infer Text extends string
      ? IsWide<Text> extends true
        ? string
        : ReplacePathParameters<Tail, Values, Missing, `${Done}${Before}${Text}`>
      : never
    : `${Done}${S}`
  : `${Done}${S}`;

type CollectPathParameters<
  S extends string,
  Names extends string = never,
> = S extends `${string}{${infer Rest}`
  ? ScanPathParameter<Rest> extends [infer Name extends string, infer Tail extends string]
    ? CollectPathParameters<Tail, Names | Trim<Name>>
    : Names
  : Names;

/** The placeholder names of a constant template: `"/users/{id}"` gives `"id"`. */
export type ExtractPathParameters<Template extends string> = Refine<
  Template,
  CollectPathParameters<Template>
>;

/** `true` when the runtime certainly looks for `{name}` and `onMissing` is known. */
type IsKnownScanner<Options> = [
  KnownOption<Options, "delimiters", readonly ["{", "}"]>,
  KnownOption<Options, "onMissing", "Leave">,
] extends [readonly ["{", "}"], OnMissing]
  ? true
  : false;

/** The parameters a template needs. Any keys are allowed when the names are not known. */
export type PathParametersFor<
  Template extends string,
  Options extends PathParameterOptions = NoOptions,
> = [IsStringLiteral<Template>, IsKnownScanner<Options>] extends [true, true]
  ? Record<ExtractPathParameters<Template>, PathParameterValue>
  : Record<string, PathParameterValue>;

/** Refuses a key that is not in the template. */
export type ExactPathParameters<
  Template extends string,
  Values extends PathParametersFor<Template, Options>,
  Options extends PathParameterOptions = NoOptions,
> = Values & Record<Exclude<keyof Values, keyof PathParametersFor<Template, Options>>, never>;

type DelimitersError<Delimiters> = Delimiters extends readonly [
  infer Open extends string,
  infer Close extends string,
]
  ? AllStringLiteral<[Open, Close]> extends true
    ? "" extends Open | Close
      ? InvalidDelimiters
      : Open extends Close
        ? InvalidDelimiters
        : never
    : InvalidDelimiters
  : never;

/**
 * `true` when the template starts with `/` and plain text, so a value cannot add a scheme or a host.
 */
type HasFixedStart<Template extends string> = Template extends `/${infer First}${string}`
  ? First extends SlashLike | "{" | Noise
    ? false
    : true
  : false;

/** Values that can add a dot segment, a scheme or userinfo. A number cannot. */
type IsRiskyValue<Value, IsFixed extends boolean> = Value extends string
  ? IsStringLiteral<Value> extends true
    ? Value extends "" | "." | ".."
      ? true
      : IsFixed extends true
        ? false
        : Value extends `${string}${":" | "@"}${string}`
          ? true
          : false
    : true
  : false;

/** `true` when `withPathParameters` can fail with `PathTraversal`. `%2{x}` can become `%2e`. */
type CanChangeRoute<Template extends string, Options, Values> = [
  IsStringLiteral<Template>,
  IsKnownScanner<Options>,
] extends [true, true]
  ? Template extends `${string}%${string}`
    ? true
    : | IsRiskyValue<Values[keyof Values], HasFixedStart<Template>>
      | ("Empty" extends OptionValue<Options, "onMissing"> ? true : false)
  : true;

/** Only the errors that these options and values can cause. */
export type WithPathParametersError<
  Options extends PathParameterOptions = NoOptions,
  Template extends string = string,
  Values = Record<string, PathParameterValue>,
> = Options extends unknown
  ? | ("Fail" extends OptionValue<Options, "onMissing"> ? MissingPathParameter : never)
    | DelimitersError<OptionValue<Options, "delimiters">>
    | (true extends CanChangeRoute<Template, Options, Values> ? PathTraversal : never)
  : never;

type WithPathParametersText<Template extends string, Values, Options> = Template extends unknown
  ? Values extends unknown
    ? Options extends unknown
      ? [IsStringLiteral<Template>, IsKnownScanner<Options>] extends [true, true]
        ? ReplacePathParameters<
            Template,
            Values,
            KnownOption<Options, "onMissing", "Leave"> & OnMissing
          >
        : string
      : never
    : never
  : never;

/** Mirrors `withPathParameters`. */
export type WithPathParametersResult<
  Template extends string,
  Values,
  Options extends PathParameterOptions = NoOptions,
> = Result.Result<
  WithPathParametersText<Template, Values, Options>,
  WithPathParametersError<Options, Template, Values>
>;

// Encoding: `src/encoding.ts`

/** What `encodeURI` keeps, and `|`. */
type PlainCharacter =
  | LowerAlpha
  | UpperAlpha
  | Digit
  | "-"
  | "_"
  | "."
  | "~"
  | "!"
  | "*"
  | "'"
  | "("
  | ")"
  | ";"
  | ","
  | "/"
  | "?"
  | ":"
  | "@"
  | "&"
  | "="
  | "+"
  | "$"
  | "#"
  | "|";

/** What `encodeURI` writes for the other printable ASCII characters. */
interface UriCodes {
  " ": "%20";
  '"': "%22";
  "%": "%25";
  "<": "%3C";
  ">": "%3E";
  "[": "%5B";
  "\\": "%5C";
  "]": "%5D";
  "^": "%5E";
  "`": "%60";
  "{": "%7B";
  "}": "%7D";
}

interface HashCodes extends Omit<UriCodes, "^" | "{" | "}"> {
  "^": "^";
  "{": "{";
  "}": "}";
}

interface ParamCodes extends UriCodes {
  "#": "%23";
  "&": "%26";
  "+": "%2B";
  "/": "%2F";
  "?": "%3F";
}

/** A `%` can start `%2F`, which stays, so it is not exact. */
interface PathCodes extends Omit<ParamCodes, "%" | "/"> {
  "%": string;
}

interface QueryCodes extends Omit<ParamCodes, " "> {
  " ": "+";
  "!": "%21";
  $: "%24";
  "'": "%27";
  "(": "%28";
  ")": "%29";
  ",": "%2C";
  ":": "%3A";
  ";": "%3B";
  "=": "%3D";
  "@": "%40";
  "|": "%7C";
  "~": "%7E";
}

/**
 * Replaces each character by its code. A character that is neither in the table nor in `Plain`, such
 * as `é`, makes the result `string`.
 */
type EncodeText<
  S extends string,
  Codes,
  Plain extends string = PlainCharacter,
  Done extends string = "",
> = S extends `${infer C}${infer Rest}`
  ? C extends keyof Codes
    ? string extends Codes[C]
      ? string
      : EncodeText<Rest, Codes, Plain, `${Done}${Codes[C] & string}`>
    : C extends Plain
      ? EncodeText<Rest, Codes, Plain, `${Done}${C}`>
      : string
  : Done;

export type EncodeResult<S extends string> = Refine<S, EncodeText<S, UriCodes>>;

export type EncodeHashResult<S extends string> = Refine<S, EncodeText<S, HashCodes>>;

export type EncodePathResult<S extends string> = Refine<S, EncodeText<S, PathCodes>>;

export type EncodeParamResult<S extends string> = Refine<S, EncodeText<S, ParamCodes>>;

export type EncodeQueryResult<S extends string> = Refine<S, EncodeText<S, QueryCodes>>;

interface HostDelimiterCodes {
  " ": "%20";
  '"': "%22";
  "#": "%23";
  "/": "%2F";
  "<": "%3C";
  ">": "%3E";
  "?": "%3F";
  "@": "%40";
  "\\": "%5C";
  "^": "%5E";
  "`": "%60";
  "|": "%7C";
}

/** Mirrors `encodeHost` for ASCII. Another character becomes Punycode, which is not modeled. */
export type EncodeHostResult<S extends string> = Refine<
  S,
  EncodeText<
    Lowercase<S>,
    HostDelimiterCodes,
    Exclude<PlainCharacter, UpperAlpha> | "[" | "]" | "{" | "}"
  >
>;

/** Mirrors `encodeHostDelimiters`, which leaves everything else as it is. */
type EncodeHostDelimiters<
  S extends string,
  Done extends string = "",
> = S extends `${infer C}${infer Rest}`
  ? C extends keyof HostDelimiterCodes
    ? EncodeHostDelimiters<Rest, `${Done}${HostDelimiterCodes[C]}`>
    : C extends Noise | "\u007F"
      ? string
      : EncodeHostDelimiters<Rest, `${Done}${C}`>
  : Done;

/** Decodes `%20`, and writes `Slash` for `%2F`. Any other escape makes the result `string`. */
type DecodeText<
  S extends string,
  Slash extends string,
  Done extends string = "",
> = S extends `${infer Head}%${infer Tail}`
  ? Tail extends `20${infer Rest}`
    ? DecodeText<Rest, Slash, `${Done}${Head} `>
    : Tail extends `2${"F" | "f"}${infer Rest}`
      ? DecodeText<Rest, Slash, `${Done}${Head}${Slash}`>
      : string
  : `${Done}${S}`;

export type DecodeResult<S extends string> = Refine<S, DecodeText<S, "/">>;

export type DecodePathResult<S extends string> = Refine<S, DecodeText<S, "%2F">>;

export type DecodeQueryResult<S extends string> = Refine<
  S,
  DecodeText<ReplaceAll<S, "+", " ">, "/">
>;

// Base: `src/utils/base.ts`

type StripLeadingSlashes<S extends string> = S extends `/${infer Rest}`
  ? StripLeadingSlashes<Rest>
  : S;

/** What follows the base, or `false` when the input does not start with it. */
type AfterBase<
  Input extends string,
  Base extends string,
> = Input extends `${WithoutTrailingSlash<Base>}${infer Rest}`
  ? Rest extends "" | `${"/" | "?" | "#"}${string}`
    ? Rest
    : false
  : false;

type WithBaseLiteral<Input extends string, Base extends string> =
  CollapseLeadingSlashes<Input, Base> extends infer Path extends string
    ? Base extends "" | "/"
      ? Path
      : HasProtocolLiteral<Input, false, false> extends true
        ? Path
        : AfterBase<Path, Base> extends string
          ? Path
          : JoinURL<WithoutTrailingSlash<Base>, [Path]>
    : string;

/** Mirrors `withBase`. */
export type WithBaseResult<Input extends string, Base extends string> = Input extends unknown
  ? Base extends unknown
    ? AllStringLiteral<[Input, Base]> extends true
      ? WithBaseLiteral<Input, Base>
      : string
    : never
  : never;

type WithoutBaseLiteral<Input extends string, Base extends string> = Base extends "" | "/"
  ? Input
  : AfterBase<Input, Base> extends infer Rest
    ? Rest extends string
      ? CollapsePath<WithLeadingSlash<Rest>>
      : Input
    : never;

/** Mirrors `withoutBase`. */
export type WithoutBaseResult<Input extends string, Base extends string> = Input extends unknown
  ? Base extends unknown
    ? AllStringLiteral<[Input, Base]> extends true
      ? WithoutBaseLiteral<Input, Base>
      : string
    : never
  : never;

// Host: `src/utils/host.ts`

/** Mirrors `stripPort`. */
type StripPort<Host extends string> =
  SplitLast<Host, ":"> extends [infer Name extends string, infer Port extends string]
    ? Name extends "" | `${string}:`
      ? Host
      : Port extends ""
        ? Name
        : IsAllDigits<Port> extends true
          ? Name
          : Host
    : Host;

/** Mirrors `withHost`. */
export type WithHostResult<Input extends string, NewHost extends string> = Input extends unknown
  ? NewHost extends unknown
    ? AllStringLiteral<[Input, NewHost]> extends true
      ? NewHost extends ""
        ? Input
        : HasAuthority<Input> extends true
          ? EditURL<Input, { host: EncodeHostDelimiters<NewHost> }>
          : Input
      : string
    : never
  : never;

type IsAllDigits<S extends string> = S extends `${Digit}${infer Rest}`
  ? Rest extends ""
    ? true
    : IsAllDigits<Rest>
  : false;

/**
 * Whether a constant is an integer from 1 to 65535. `"Unknown"` for a leading zero: `"0080"` is port
 * 80, and that text cannot be computed.
 */
type PortCheck<Port extends string> =
  IsAllDigits<Port> extends true
    ? Port extends `0${infer Rest}`
      ? Rest extends ""
        ? "Invalid"
        : "Unknown"
      : Port extends `${infer _1}${infer _2}${infer _3}${infer _4}${infer Tail}`
        ? Tail extends "" | Digit
          ? [Tail, Port] extends [Digit, infer Five]
            ? IsPortOfFiveDigits<Five & string>
            : "Valid"
          : "Invalid"
        : "Valid"
    : "Invalid";

/** Five digits without a leading zero, compared with 65535 from the left. */
type IsPortOfFiveDigits<Port extends string> = Port extends
  | `${"1" | "2" | "3" | "4" | "5"}${string}`
  | `6${"0" | "1" | "2" | "3" | "4"}${string}`
  | `65${"0" | "1" | "2" | "3" | "4"}${string}`
  | `655${"0" | "1" | "2"}${string}`
  | `6553${"0" | "1" | "2" | "3" | "4" | "5"}`
  ? "Valid"
  : "Invalid";

type CheckPort<Port extends string | number> = Port extends unknown
  ? IsStringLiteral<`${Port}`> extends true
    ? PortCheck<`${Port}`>
    : "Unknown"
  : never;

type WithPortText<Input extends string, Port extends string | number> = Input extends unknown
  ? Port extends unknown
    ? CheckPort<Port> extends "Invalid"
      ? never
      : IsStringLiteral<Input> extends true
        ? HostOf<Input> extends ""
          ? Input
          : CheckPort<Port> extends "Valid"
            ? EditURL<Input, { host: `${StripPort<HostOf<Input>>}:${Port}` }>
            : string
        : string
    : never
  : never;

/**
 * Mirrors `withPort`. A constant port that is valid cannot fail, so its error is `never`; one that is
 * not valid cannot succeed.
 */
export type WithPortResult<Input extends string, Port extends string | number> = Result.Result<
  WithPortText<Input, Port>,
  CheckPort<Port> extends "Valid" ? never : InvalidPort
>;

/** Mirrors `withoutPort`. */
export type WithoutPortResult<Input extends string> = Refine<
  Input,
  Input extends unknown
    ? HostOf<Input> extends ""
      ? Input
      : EditURL<Input, { host: StripPort<HostOf<Input>> }>
    : never
>;

/** Mirrors `withoutAuth`. */
export type WithoutAuthResult<Input extends string> = Refine<
  Input,
  Input extends unknown
    ? HasAuthority<Input> extends true
      ? EditURL<Input, { auth: "" }>
      : Input
    : never
>;

// Checks: `src/utils/predicates.ts`, `compare.ts` and `protocol.ts`

export type IsEmptyURLResult<S extends string> = Refine<
  S,
  S extends "" | "/" ? true : false,
  boolean
>;

export type IsNonEmptyURLResult<S extends string> = Refine<
  S,
  S extends "" | "/" ? false : true,
  boolean
>;

/** Mirrors `canonical`. */
type CanonicalURL<S extends string, Encoding, Leading, Trailing> = (
  Encoding extends true ? S : NormalizeURL<S>
) extends infer Encoded extends string
  ? (
      Trailing extends true ? Encoded : WithoutTrailingSlashResult<Encoded, true>
    ) extends infer Trimmed extends string
    ? Leading extends true
      ? Trimmed
      : Refine<Trimmed, WithLeadingSlash<Trimmed>>
    : string
  : string;

type IsSameText<A extends string, B extends string> = true extends IsWide<A> | IsWide<B>
  ? boolean
  : A extends B
    ? B extends A
      ? true
      : false
    : false;

/** Mirrors `isEqual`. */
export type IsEqualResult<A extends string, B extends string, Options> = A extends unknown
  ? B extends unknown
    ? AllStringLiteral<[A, B]> extends true
      ? [
          KnownFlag<Options, "encoding">,
          KnownFlag<Options, "leadingSlash">,
          KnownFlag<Options, "trailingSlash">,
        ] extends [
          infer Encoding extends boolean,
          infer Leading extends boolean,
          infer Trailing extends boolean,
        ]
        ? IsSameText<
            CanonicalURL<A, Encoding, Leading, Trailing>,
            CanonicalURL<B, Encoding, Leading, Trailing>
          >
        : boolean
      : boolean
    : never
  : never;

type HasProtocolLiteral<S extends string, AcceptRelative extends boolean, Strict extends boolean> =
  SplitScheme<StripParseNoise<S>> extends [infer Scheme extends string, infer Rest extends string]
    ? Scheme extends ""
      ? AfterAuthoritySlashes<"", Rest> extends string
        ? Strict extends true
          ? false
          : AcceptRelative
        : false
      : Strict extends true
        ? Rest extends `${SlashLike}${string}`
          ? true
          : false
        : true
    : boolean;

/** Mirrors `hasProtocol`. */
export type HasProtocolResult<
  S extends string,
  AcceptRelative extends boolean,
  Strict extends boolean,
> = Refine<S, S extends unknown ? HasProtocolLiteral<S, AcceptRelative, Strict> : never, boolean>;

// Parsed parts: `src/parse.ts`

/** Mirrors `parseAuth`. */
export type ParseAuthResult<S extends string> = Refine<
  S,
  S extends `${infer Username}:${infer Password}`
    ? { readonly password: DecodeResult<Password>; readonly username: DecodeResult<Username> }
    : { readonly password: ""; readonly username: DecodeResult<S> },
  ParsedAuth
>;

interface HostParts<Hostname extends string, Port extends string> {
  readonly hostname: DecodeResult<Hostname>;
  readonly port: OptionOf<Port>;
}

/** `After` must be a port, else the whole text is the name. */
type ParsePort<Name extends string, After extends string, Whole extends string> = After extends
  | ""
  | ":"
  ? HostParts<Name, "">
  : After extends `:${infer Port}`
    ? IsAllDigits<Port> extends true
      ? HostParts<Name, Port>
      : HostParts<Whole, "">
    : HostParts<Whole, "">;

type ParseNamedHost<S extends string> = S extends `${infer Name}:${infer Port}`
  ? Name extends `${string}/${string}`
    ? HostParts<S, "">
    : ParsePort<Name, `:${Port}`, S>
  : HostParts<S, "">;

/** Mirrors `parseHost`. */
export type ParseHostResult<S extends string> = Refine<
  S,
  S extends `[${infer Address}]${infer After}`
    ? After extends "" | `:${string}`
      ? ParsePort<`[${Address}]`, After, S>
      : ParseNamedHost<S>
    : ParseNamedHost<S>,
  ParsedHost
>;

/** The text a plain field writes: missing is `""`, and an optional or wide field is `string`. */
type StringifyText<P, Key extends string> = Key extends keyof P
  ? [P[Key]] extends [infer Text extends string]
    ? SingleText<Text>
    : string
  : "";

/** The text an `Option` field writes. An `Option<string>` can be either, so it is `string`. */
type StringifyOption<P, Key extends string> = Key extends keyof P
  ? [P[Key]] extends [Option.None<unknown>]
    ? ""
    : [P[Key]] extends [Option.Some<infer Text extends string>]
      ? SingleText<Text>
      : string
  : "";

type IsAbsent<P, Key extends string> = Key extends keyof P
  ? [P[Key]] extends [Option.None<unknown>]
    ? true
    : false
  : true;

/** Mirrors `stringifyParsedURL`. */
export type StringifyParsedURLResult<P> = P extends unknown
  ? StringifyURLState<{
      auth: StringifyOption<P, "auth">;
      hasAuthority: IsAbsent<P, "host"> extends true ? false : true;
      hash: StringifyText<P, "hash">;
      host: StringifyOption<P, "host">;
      pathname: StringifyText<P, "pathname">;
      protocol: StringifyOption<P, "protocol">;
      search: StringifyText<P, "search">;
    }>
  : never;

// Query: `src/query.ts`

type WideQuery = Record<string, string | string[]>;

/** `true` for a query that needs decoding, or has a key that is empty, repeated or dropped. */
type IsUnmodeledQuery<S extends string> = S extends
  | `${string}%${string}`
  | `${string}+${string}`
  | `${string}__proto__${string}`
  | `${string}constructor${string}`
  | `${string}prototype${string}`
  | `${string}&&${string}`
  | `=${string}`
  | `&${string}`
  | `${string}&=${string}`
  ? true
  : HasDuplicateKey<S>;

type PairKey<S extends string> = S extends `${infer Key}=${string}` ? Key : S;

type PairValue<S extends string> = S extends `${string}=${infer Value}` ? Value : "";

type HasDuplicateKey<
  S extends string,
  Seen extends string = never,
> = S extends `${infer Pair}&${infer Rest}`
  ? PairKey<Pair> extends Seen
    ? true
    : HasDuplicateKey<Rest, Seen | PairKey<Pair>>
  : PairKey<S> extends Seen
    ? true
    : false;

type ParsePairs<S extends string, Pairs> = S extends ""
  ? Pairs
  : S extends `${infer Pair}&${infer Rest}`
    ? ParsePairs<Rest, Pairs & Record<PairKey<Pair>, PairValue<Pair>>>
    : Pairs & Record<PairKey<S>, PairValue<S>>;

/** Mirrors `parseQuery`. */
export type ParseQueryResult<S extends string> = Refine<
  S,
  StripSearchPrefix<S> extends infer Body extends string
    ? Body extends ""
      ? Record<string, never>
      : IsUnmodeledQuery<Body> extends true
        ? WideQuery
        : Types.Simplify<ParsePairs<Body, unknown>>
    : WideQuery,
  WideQuery
>;

/** Mirrors `getQuery`. */
export type GetQueryResult<S extends string> = Refine<
  S,
  S extends unknown
    ? ParseURLState<S> extends { search: infer Search extends string }
      ? ParseQueryResult<Search>
      : WideQuery
    : never,
  WideQuery
>;
