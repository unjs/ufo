import { describe, expect, it } from "@effect/vitest";
import { Option, Record, Result, Schema, pipe } from "effect";

import {
  InvalidPort,
  Port,
  cleanDoubleSlashes,
  decode,
  encode,
  encodeHash,
  encodeHost,
  encodeParam,
  encodePath,
  encodeQueryKey,
  encodeQueryValue,
  filterQuery,
  joinRelativeURL,
  joinURL,
  normalizeURL,
  parseHost,
  parseQuery,
  parseURL,
  resolveURL,
  stringifyParsedURL,
  stringifyQuery,
  withBase,
  withFragment,
  withHost,
  withPathParameters,
  withPort,
  withProtocol,
  withQuery,
  withoutAuth,
  withoutBase,
  withoutFragment,
  withoutHost,
  withoutQuery,
} from "../src";
import { UrlText } from "./generators";

const runs = { arbitrary: { runs: 2000 } };

const NotAPort = Schema.Union([
  Schema.Int.check(Schema.isLessThan(1)),
  Schema.Int.check(Schema.isGreaterThan(65_535)),
]);

const LoneSurrogate = Schema.Literals(["\uD800", "\uDFFF", "a\uD800b"]);

describe("ports", () => {
  it.prop("a valid port is read back", [Port], ([port]) => {
    const host = Result.map(withPort("http://a.com/x", port), (url) => parseURL(url).host);

    expect(Result.map(host, Option.map(parseHost))).toStrictEqual(
      Result.succeed(Option.some({ hostname: "a.com", port: Option.some(`${port}`) }))
    );
  });

  it.prop("any other integer is refused", [NotAPort], ([port]) => {
    expect(withPort("http://a.com", port)).toStrictEqual(Result.fail(new InvalidPort({ port })));
  });
});

describe("applying it twice changes nothing more", () => {
  const changes = {
    cleanDoubleSlashes,
    normalizeURL,
    "parseURL and stringifyParsedURL": (url: string) => stringifyParsedURL(parseURL(url)),
    withoutAuth,
    withoutFragment,
    withoutQuery,
  };

  for (const [name, change] of Record.toEntries<string, (url: string) => string>(changes)) {
    it.prop(
      name,
      [UrlText],
      ([url]) => {
        const once = change(url);

        expect(change(once)).toBe(once);
      },
      runs
    );
  }
});

describe("a result without a host never names one", () => {
  const changes = {
    joinRelativeURL: (url: string) => joinRelativeURL("/", url),
    "joinURL with an empty base": (url: string) => joinURL("/", url),
    withoutBase: (url: string) => withoutBase(`/base/${url}`, "/base"),
    withoutHost: (url: string) => withoutHost(`http://a.com/${url}`),
  };

  for (const [name, change] of Record.toEntries<string, (url: string) => string>(changes)) {
    it.prop(
      name,
      [UrlText],
      ([url]) => {
        expect(new URL(change(url), "http://base.test").host).toBe("base.test");
      },
      runs
    );
  }

  it.prop(
    "resolveURL keeps the host of its base",
    [UrlText],
    ([url]) => {
      expect(new URL(resolveURL("http://a.com/x", url)).host).toBe("a.com");
    },
    runs
  );
});

describe("encoding", () => {
  it.prop("encodeParam is undone by decode", [Schema.String], ([text]) => {
    expect(decode(encodeParam(text))).toBe(text.toWellFormed());
  });

  it.prop(
    "a query survives being written and read",
    [Schema.String, Schema.String],
    ([key, value]) => {
      const name = `k${key}`;

      expect({ ...parseQuery(stringifyQuery({ [name]: value })) }).toStrictEqual({
        [name.toWellFormed()]: value.toWellFormed(),
      });
    }
  );

  it.prop("no encoder throws on a lone surrogate", [LoneSurrogate], ([text]) => {
    const encoded = [
      encode(text),
      encodeHash(text),
      encodeHost(text),
      encodeParam(text),
      encodePath(text),
      encodeQueryKey(text),
      encodeQueryValue(text),
    ];

    expect(encoded.join("")).toMatch(/^[\w%.-]+$/u);
  });
});

const keep = (key: string) => key !== "b";

/** Letters of several scripts, in the two forms that `encodeHost` must not mix up. */
const Label = Schema.String.check(
  Schema.isPattern(/^[a-z\u00E0-\u00FE\u0430-\u044F\u4E00-\u4EFF]{1,20}$/u)
);

describe("encodeHost", () => {
  it.prop("writes Punycode as the platform does", [Label], ([label]) => {
    expect(encodeHost(`${label}.com`)).toBe(new URL(`http://${label}.com`).host);
  });
});

describe("withPathParameters", () => {
  it.prop("a value never changes the number of segments", [Schema.String], ([value]) => {
    const segments = Result.map(
      withPathParameters("/a/{value}/b", { value }),
      (path) => new URL(path, "http://a.com").pathname.split("/").length
    );

    expect(Result.getOrElse(segments, () => 4)).toBe(4);
  });
});

describe("the data-last form equals the data-first form", () => {
  it.prop("for every function that has both", [UrlText], ([url]) => {
    expect(pipe(url, withBase("/b"))).toBe(withBase(url, "/b"));
    expect(pipe(url, withoutBase("/b"))).toBe(withoutBase(url, "/b"));
    expect(pipe(url, withQuery({ b: "1" }))).toBe(withQuery(url, { b: "1" }));
    expect(pipe(url, filterQuery(keep))).toBe(filterQuery(url, keep));
    expect(pipe(url, withFragment("f"))).toBe(withFragment(url, "f"));
    expect(pipe(url, withHost("h"))).toBe(withHost(url, "h"));
    expect(pipe(url, withProtocol("ftp://"))).toBe(withProtocol(url, "ftp://"));
    expect(pipe(url, withPort(80))).toStrictEqual(withPort(url, 80));
  });
});

describe("parseQuery is safe from prototype pollution", () => {
  it.prop("whatever the rest of the query is", [Schema.String], ([query]) => {
    const parsed = parseQuery(`${query}&__proto__=x&constructor=x&prototype=x`);

    expect(Object.getPrototypeOf(parsed)).toBeNull();
    expect(
      ["__proto__", "constructor", "prototype"].filter((key) => Record.has(parsed, key))
    ).toStrictEqual([]);
  });
});
