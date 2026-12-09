import { describe, expect, test } from "vitest";
import { normalizeURL, parsePath, stringifyParsedURL, withQuery } from "../src";

describe("parsePath", () => {
  const lineTerminators = [
    ["LF", "\n"],
    ["CR", "\r"],
    ["CRLF", "\r\n"],
    ["line separator", "\u2028"],
    ["paragraph separator", "\u2029"],
  ];

  for (const [name, separator] of lineTerminators) {
    test(`preserves ${name} and the rest of the fragment`, () => {
      const hash = `#first${separator}second?query#last`;
      const input = `/docs?mode=preview${hash}`;
      const parsed = parsePath(input);

      expect(parsed).toEqual({
        pathname: "/docs",
        search: "?mode=preview",
        hash,
      });
      expect(stringifyParsedURL(parsed)).toBe(input);
    });
  }

  test("preserves encoded line terminators", () => {
    expect(parsePath("/docs#first%0Asecond")).toEqual({
      pathname: "/docs",
      search: "",
      hash: "#first%0Asecond",
    });
  });

  test("preserves a relative URL fragment when updating its query", () => {
    const hash = "#first\u2028second\u2029last";
    expect(withQuery(`/docs?old=value${hash}`, { page: 2 })).toBe(
      `/docs?old=value&page=2${hash}`,
    );
  });

  test("normalizes the complete Unicode fragment of a relative URL", () => {
    const input = "/docs#first\u2028second\u2029last";
    const nativeURL = new URL(input, "https://example.com");
    expect(normalizeURL(input)).toBe(nativeURL.pathname + nativeURL.hash);
  });
});
