import { describe, expect, it } from "@effect/vitest";
import { Result } from "effect";

import {
  cleanDoubleSlashes,
  encode,
  encodeHost,
  encodeParam,
  encodePath,
  encodeQueryKey,
  encodeQueryValue,
  hasProtocol,
  hasTrailingSlash,
  isEqual,
  isRelative,
  isSamePath,
  isScriptProtocol,
  joinRelativeURL,
  joinURL,
  normalizeURL,
  parseFilename,
  parseHost,
  parseURL,
  resolveURL,
  withBase,
  withFragment,
  withHost,
  withHttps,
  withLeadingSlash,
  withPathParameters,
  withPort,
  withProtocol,
  withQuery,
  withTrailingSlash,
  withoutBase,
  withoutHost,
  withoutLeadingSlash,
  withoutPort,
  withoutProtocol,
  withoutQuery,
  withoutTrailingSlash,
} from "../src";
import type { IsStringLiteral } from "../src/_types";

/** The type when it is one constant, or `never` when it is wide or has a hole. */
type Constant<A extends string | boolean> = boolean extends A
  ? never
  : A extends string
    ? IsStringLiteral<A> extends true
      ? A
      : never
    : A;

/** Compiles only when the inferred type is the constant `expected`. The test then compares the values. */
const exact = <const A extends string | boolean>(actual: A, expected: Constant<A>) => ({
  actual,
  expected,
});

const cases = [
  exact(cleanDoubleSlashes("//a//b?c=//d"), "/a/b?c=//d"),
  exact(encode("a b|c"), "a%20b|c"),
  exact(encodeHost("Evil.com/p"), "evil.com%2Fp"),
  exact(encodeParam("a/b?c"), "a%2Fb%3Fc"),
  exact(encodePath("a b#c&d"), "a%20b%23c%26d"),
  exact(encodeQueryKey("a=b c"), "a%3Db+c"),
  exact(encodeQueryValue("a b&c+d"), "a+b%26c%2Bd"),
  exact(hasProtocol("java\nscript:x"), true),
  exact(hasProtocol("//a.com"), false),
  exact(hasProtocol("//a.com", { acceptRelative: true }), true),
  exact(hasTrailingSlash("/a?b=/", true), false),
  exact(isEqual("/a%2Fb", "/a/b"), false),
  exact(isEqual("/a b/", "a%20b"), true),
  exact(isRelative("../a"), true),
  exact(isSamePath("/a/?b", "/a?b"), true),
  exact(isScriptProtocol("java\tscript:"), true),
  exact(isScriptProtocol("https:"), false),
  exact(joinRelativeURL(".//a", "b"), ".//a/b"),
  exact(joinRelativeURL("/a", "../b", "./c"), "/b/c"),
  exact(joinRelativeURL("https://a.com/x", "../../../b"), "https://a.com/b"),
  exact(joinURL("/", "//evil.com"), "/evil.com"),
  exact(joinURL("https://a.com/", "/b", "./c"), "https://a.com/b/c"),
  exact(normalizeURL("/a?q=1 2&r=3#x y"), "/a?q=1+2&r=3#x%20y"),
  exact(normalizeURL("HTTP://Foo.com/a b"), "http://foo.com/a%20b"),
  exact(normalizeURL("http://x.io\\b"), "http://x.io/b"),
  exact(parseFilename("/a/b.txt").value, "b.txt"),
  exact(parseHost("[::1]:8080").hostname, "[::1]"),
  exact(parseHost("a.com:8080").port.value, "8080"),
  exact(parseURL("http://user:pw@a.com/x").auth.value, "user:pw"),
  exact(parseURL("http://a.com\\@evil.com/x").host.value, "a.com"),
  exact(parseURL("https://a@b@evil.com/x").host.value, "evil.com"),
  exact(parseURL("mailto:a@b").pathname, "a@b"),
  exact(resolveURL("http://a.com/b?c=1#d", "e?f=2"), "http://a.com/b/e?c=1&f=2#d"),
  exact(withBase("", "/b"), "/b"),
  exact(withBase("/b/c", "/b"), "/b/c"),
  exact(withBase("/bc", "/b"), "/b/bc"),
  exact(withFragment("/a?b#c", "d e"), "/a?b#d%20e"),
  exact(withHost("http://a.com:80/x", "b.com"), "http://b.com/x"),
  exact(withHttps("http://a.com"), "https://a.com"),
  exact(withLeadingSlash("a"), "/a"),
  exact(Result.getOrThrow(withPathParameters("/u/{id}", { id: "a/b" })), "/u/a%2Fb"),
  exact(Result.getOrThrow(withPathParameters("/u/{id}", { id: 7 })), "/u/7"),
  exact(Result.getOrThrow(withPort("http://a.com/x", 8080)), "http://a.com:8080/x"),
  exact(withProtocol("localhost:9000/a", "http://"), "http://localhost:9000/a"),
  exact(withQuery("/a?b=1#c", { d: "e f" }), "/a?b=1&d=e+f#c"),
  exact(withTrailingSlash("/a?b", true), "/a/?b"),
  exact(withoutBase("/b//evil.com", "/b"), "/evil.com"),
  exact(withoutBase("/bc", "/b"), "/bc"),
  exact(withoutHost("http://a.com//evil.com"), "/evil.com"),
  exact(withoutLeadingSlash("/a"), "a"),
  exact(withoutPort("http://a.com:80/x"), "http://a.com/x"),
  exact(withoutProtocol("https://a.com/x"), "a.com/x"),
  exact(withoutQuery("/a?b#c"), "/a#c"),
  exact(withoutTrailingSlash("/a/?b", true), "/a?b"),
];

describe("an inferred constant is the value at runtime", () => {
  it.each(cases)("$expected", ({ actual, expected }) => {
    expect(actual).toBe(expected);
  });

  it("a wide input has a wide type", () => {
    const wide = ["/a"].join("");

    // @ts-expect-error -- `string` is not a constant, so `exact` refuses it.
    expect(exact(withQuery(wide, { b: 1 }), "/a?b=1").actual).toBe("/a?b=1");
  });
});
