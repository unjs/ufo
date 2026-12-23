import { describe, expect, it } from "@effect/vitest";

import { hasTrailingSlash, withTrailingSlash, withoutTrailingSlash } from "../src";

describe("hasTrailingSlash", () => {
  it.each([
    ["/foo/", false, true],
    ["/foo", false, false],
    ["/foo?next=/", false, true],
    ["/foo?next=/", true, false],
    ["/foo/?a=1", true, true],
  ] as const)("%s with %s: %s", (input, respectQueryAndFragment, out) => {
    expect(hasTrailingSlash(input, respectQueryAndFragment)).toBe(out);
  });
});

describe("withTrailingSlash, queryParams: false", () => {
  const tests = [
    { input: "", out: "/" },
    { input: "bar", out: "bar/" },
    { input: "bar#abc", out: "bar#abc/" },
    { input: "bar/", out: "bar/" },
    { input: "foo/?123", out: "foo/?123/" },
    { input: "foo/?123#abc", out: "foo/?123#abc/" },
    { input: "foo?123", out: "foo?123/" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withTrailingSlash(t.input)).toBe(t.out);
  });

  it("falsy value", () => {
    expect(withTrailingSlash()).toBe("/");
  });
});

describe("withTrailingSlash, queryParams: true", () => {
  const tests = [
    { input: "", out: "/" },
    { input: "#", out: "#" },
    { input: "#abc", out: "#abc" },
    { input: "/#abc", out: "/#abc" },
    { input: "bar", out: "bar/" },
    { input: "bar/", out: "bar/" },
    { input: "foo/?123", out: "foo/?123" },
    { input: "foo?123", out: "foo/?123" },
    { input: "foo?123#abc", out: "foo/?123#abc" },
    { input: "foo?next=/", out: "foo/?next=/" },
    { input: "foo#a/?b", out: "foo/#a/?b" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withTrailingSlash(t.input, true)).toBe(t.out);
  });

  it("falsy value", () => {
    expect(withTrailingSlash()).toBe("/");
  });
});

describe("withoutTrailingSlash, queryParams: false", () => {
  const tests = [
    { input: "", out: "/" },
    { input: "/", out: "/" },
    { input: "bar", out: "bar" },
    { input: "bar#abc", out: "bar#abc" },
    { input: "bar/#abc", out: "bar/#abc" },
    { input: "foo/?123", out: "foo/?123" },
    { input: "foo/?123#abc", out: "foo/?123#abc" },
    { input: "foo/?k=/", out: "foo/?k=" },
    { input: "foo/?k=v", out: "foo/?k=v" },
    { input: "foo?123", out: "foo?123" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withoutTrailingSlash(t.input)).toBe(t.out);
  });

  it("falsy value", () => {
    expect(withoutTrailingSlash()).toBe("/");
  });
});

describe("withoutTrailingSlash, queryParams: true", () => {
  const tests = [
    { input: "", out: "/" },
    { input: "/", out: "/" },
    { input: "/#abc", out: "/#abc" },
    { input: "/a/#abc", out: "/a#abc" },
    { input: "bar", out: "bar" },
    { input: "bar#abc", out: "bar#abc" },
    { input: "bar/", out: "bar" },
    { input: "bar/#abc", out: "bar#abc" },
    { input: "foo/?123", out: "foo?123" },
    { input: "foo/?123#abc", out: "foo?123#abc" },
    { input: "foo/?k=/", out: "foo?k=/" },
    { input: "foo/?k=/&x=y#abc", out: "foo?k=/&x=y#abc" },
    { input: "foo/?k=123", out: "foo?k=123" },
    { input: "foo?123", out: "foo?123" },
    { input: "foo?k=/", out: "foo?k=/" },
    { input: "foo#/", out: "foo#/" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withoutTrailingSlash(t.input, true)).toBe(t.out);
  });

  it("falsy value", () => {
    expect(withoutTrailingSlash()).toBe("/");
  });
});
