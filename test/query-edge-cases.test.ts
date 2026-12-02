import { describe, expect, test } from "vitest";
import { encodeQueryValue, parseQuery } from "../src";

describe("parseQuery edge cases", () => {
  test("ignores __proto__ and constructor keys", () => {
    expect(parseQuery("__proto__=x&constructor=y&a=1")).toEqual({ a: "1" });
  });

  test("parses a string without a leading ?", () => {
    expect(parseQuery("a=1&b=2")).toEqual({ a: "1", b: "2" });
  });
});

describe("encodeQueryValue edge cases", () => {
  test("keeps backticks unencoded", () => {
    expect(encodeQueryValue("a`b")).toBe("a`b");
  });
});
