import { describe, expect, test } from "vitest";
import { cleanDoubleSlashes } from "../src";

describe("cleanDoubleSlashes", () => {
  const tests = {
    "//foo//bar//": "/foo/bar/",
    "http://foo.com//": "http://foo.com/",
    "http://foo.com/bar//foo/": "http://foo.com/bar/foo/",
    "http://example.com/analyze//http://localhost:3000//":
      "http://example.com/analyze/http://localhost:3000/",
    // Double slashes in the query and fragment are data, not path separators
    "http://foo.com/bar//baz?next=//example.com//path":
      "http://foo.com/bar/baz?next=//example.com//path",
    "/redirect?next=//example.com/path": "/redirect?next=//example.com/path",
    "/foo//bar#//section": "/foo/bar#//section",
    "/app#//dashboard": "/app#//dashboard",
    "/foo//bar?x=1#//section": "/foo/bar?x=1#//section",
  };

  for (const input in tests) {
    test(input, () => {
      expect(cleanDoubleSlashes(input)).toBe(tests[input]);
    });
  }

  test("no input", () => {
    expect(cleanDoubleSlashes()).toBe("");
  });
});
