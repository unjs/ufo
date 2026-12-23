import { describe, expectTypeOf, it } from "@effect/vitest";
import type { Option, Result } from "effect";

import type { InvalidPort, MissingPathParameter, PathTraversal } from "../src/errors";
import { parseFilename, parseHost, parseURL, stringifyParsedURL } from "../src/parse";
import type { ParsedHost, ParsedURL } from "../src/schema";
import { withPort } from "../src/utils/host";
import { withPathParameters } from "../src/utils/path-parameters";

declare const wide: string;

declare const maybeWide: Option.Option<string>;

declare const maybeLiteral: Option.Option<"a.com">;

declare const holed: `http://${string}/x`;

declare const holedPath: `/a/${string}`;

declare const strict: boolean;

describe("literal types survive Option and Result", () => {
  it("parseURL keeps every part as an exact Some or None", () => {
    expectTypeOf(parseURL("https://u:p@x.io/a?b=1#c")).toEqualTypeOf<{
      readonly auth: Option.Some<"u:p">;
      readonly hash: "#c";
      readonly host: Option.Some<"x.io">;
      readonly pathname: "/a";
      readonly protocol: Option.Some<"https:">;
      readonly search: "?b=1";
    }>();
    expectTypeOf(parseURL("//x.io/a").protocol).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseURL("//x.io/a").host).toEqualTypeOf<Option.Some<"x.io">>();
    expectTypeOf(parseURL("///a").host).toEqualTypeOf<Option.Some<"a">>();
    expectTypeOf(parseURL("file:///a").host).toEqualTypeOf<Option.Some<"">>();
    expectTypeOf(parseURL("file:/a").host).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseURL("mailto:a@b").host).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseURL("javascript:x").protocol).toEqualTypeOf<Option.Some<"javascript:">>();
    expectTypeOf(parseURL("/a?b").host).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseURL("/a?b").search).toEqualTypeOf<"?b">();
  });

  it("parseURL widens to the schema type, never to any", () => {
    expectTypeOf(parseURL(wide)).toEqualTypeOf<ParsedURL>();
    expectTypeOf(parseURL(wide).host).toEqualTypeOf<Option.Option<string>>();
    expectTypeOf(parseURL("http://a.com/x")).toExtend<ParsedURL>();
    expectTypeOf(parseURL("/x")).toExtend<ParsedURL>();
  });

  it("a parsed URL is readonly", () => {
    const parsed = parseURL(wide);
    // @ts-expect-error -- parsed values are readonly
    parsed.pathname = "/b";
  });

  it("parseHost and parseFilename are exact", () => {
    expectTypeOf(parseHost("a.com:80").port).toEqualTypeOf<Option.Some<"80">>();
    expectTypeOf(parseHost("a.com").port).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseHost("[::1]:").port).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseHost("[::1]:80").hostname).toEqualTypeOf<"[::1]">();
    expectTypeOf(parseHost(wide)).toEqualTypeOf<ParsedHost>();
    expectTypeOf(parseFilename("/a/b.txt")).toEqualTypeOf<Option.Some<"b.txt">>();
    expectTypeOf(parseFilename("/a/.b", { strict: true })).toEqualTypeOf<Option.None<never>>();
    expectTypeOf(parseFilename(wide)).toEqualTypeOf<Option.Option<string>>();
  });

  it("stringifyParsedURL round-trips literals and never claims an unsure one", () => {
    expectTypeOf(
      stringifyParsedURL(parseURL("https://u:p@x.io/a?b=1#c"))
    ).toEqualTypeOf<"https://u:p@x.io/a?b=1#c">();
    expectTypeOf(stringifyParsedURL(parseURL("//x.io/a"))).toEqualTypeOf<"//x.io/a">();
    expectTypeOf(stringifyParsedURL(parseURL("///a"))).toEqualTypeOf<"//a">();
    expectTypeOf(stringifyParsedURL(parseURL("file:///a"))).toEqualTypeOf<"file:///a">();
    expectTypeOf(stringifyParsedURL({ pathname: "/a", search: "b" })).toEqualTypeOf<"/a?b">();
    expectTypeOf(stringifyParsedURL({ host: maybeWide, pathname: "/a" })).toEqualTypeOf<string>();
    expectTypeOf(
      stringifyParsedURL({ host: maybeLiteral, pathname: "/a" })
    ).toEqualTypeOf<string>();
    expectTypeOf(stringifyParsedURL(parseURL(wide))).toEqualTypeOf<string>();
  });

  it("withPort cannot fail for a valid constant port, nor succeed for an invalid one", () => {
    expectTypeOf(withPort("http://a.com/x", 8080)).toEqualTypeOf<
      Result.Result<"http://a.com:8080/x">
    >();
    expectTypeOf(withPort("http://a.com/x", 0)).toEqualTypeOf<Result.Result<never, InvalidPort>>();
    expectTypeOf(withPort(wide, 80)).toEqualTypeOf<Result.Result<string>>();
    expectTypeOf(withPort("http://a.com/x", wide)).toEqualTypeOf<
      Result.Result<string, InvalidPort>
    >();
    expectTypeOf(withPort(8080)("http://a.com/x")).toEqualTypeOf<
      Result.Result<"http://a.com:8080/x">
    >();

    // @ts-expect-error -- a port is a string or a number
    withPort("http://a.com", true);
  });

  it("a template literal type with a hole is never claimed to be Some", () => {
    expectTypeOf(parseURL(holed)).toEqualTypeOf<ParsedURL>();
    expectTypeOf(parseFilename(holedPath)).toEqualTypeOf<Option.Option<string>>();
    expectTypeOf(parseFilename("/a/.b", { strict })).toEqualTypeOf<Option.Option<".b">>();
  });

  it("withPathParameters lists only the errors its options can cause", () => {
    expectTypeOf(withPathParameters("/u/{id}", { id: "a" })).toEqualTypeOf<Result.Result<"/u/a">>();
    expectTypeOf(withPathParameters("/u/{id}", { id: "a" }, { onMissing: "Fail" })).toEqualTypeOf<
      Result.Result<"/u/a", MissingPathParameter>
    >();
    expectTypeOf(
      withPathParameters("/u/{{id}}", { id: "a" }, { delimiters: ["{{", "}}"] })
    ).toEqualTypeOf<Result.Result<string, PathTraversal>>();
    expectTypeOf(
      withPathParameters("/u/{{id}}", { id: "a" }, { delimiters: ["{{", "}}"], onMissing: "Fail" })
    ).toEqualTypeOf<Result.Result<string, MissingPathParameter | PathTraversal>>();

    // @ts-expect-error -- id is missing
    withPathParameters("/u/{id}", {});
    // @ts-expect-error -- extra is not in the template
    withPathParameters("/u/{id}", { extra: "b", id: "a" });
    // @ts-expect-error -- v3 spelling
    withPathParameters("/u/{id}", { id: "a" }, { onMissing: "throw" });
  });
});
