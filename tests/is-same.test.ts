import { describe, expect, it } from "@effect/vitest";

import { isEqual, isSamePath } from "../src";

describe("isSamePath", () => {
  it.each([
    ["/foo", "/foo"],
    ["/foo", "/foo/"],
    ["/", ""],
    ["/%D1%82%D0%B5%D1%81%D1%82", "/тест"],
    ["/foo/?a=1", "/foo?a=1"],
    ["/foo?a=1 2", "/foo?a=1+2"],
  ] as const)("%s is %s", (a, b) => {
    expect(isSamePath(a, b)).toBe(true);
  });

  it.each([
    ["/foo", "/bar"],
    ["/foo", "foo"],
    ["/a%2Fb", "/a/b"],
    ["/a%3Fb", "/a?b"],
    ["/a?x=1%262", "/a?x=1&2"],
    ["//a.com/b", "/a.com/b"],
  ] as const)("%s is not %s", (a, b) => {
    expect(isSamePath(a, b)).toBe(false);
  });
});

describe("isEqual", () => {
  it.each([
    ["/foo", "/foo/", {}, true],
    ["foo", "/foo", {}, true],
    ["foo", "/foo/", {}, true],
    ["/foo%20bar/", "/foo bar", {}, true],
    ["HTTP://A.com/b/#c", "http://a.com/b#c", {}, true],
    ["/a%2Fb", "/a/b", {}, false],
    ["/foo", "/foo/", { trailingSlash: true }, false],
    ["/foo/?a", "/foo?a", { trailingSlash: true }, false],
    ["foo", "/foo", { leadingSlash: true }, false],
    ["/foo%20bar", "/foo bar", { encoding: true }, false],
  ] as const)("%s and %s with %o: %s", (a, b, options, out) => {
    expect(isEqual(a, b, options)).toBe(out);
  });
});
