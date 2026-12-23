import { describe, expect, it } from "@effect/vitest";

import { cleanDoubleSlashes } from "../src";

describe("cleanDoubleSlashes", () => {
  const tests = [
    { input: "//foo//bar//", out: "/foo/bar/" },
    {
      input: "http://example.com/analyze//http://localhost:3000//",
      out: "http://example.com/analyze/http://localhost:3000/",
    },
    { input: "http://foo.com//", out: "http://foo.com/" },
    { input: "http://foo.com/bar//foo/", out: "http://foo.com/bar/foo/" },
  ];

  it.each(tests)("$input", (t) => {
    expect(cleanDoubleSlashes(t.input)).toBe(t.out);
  });

  it("no input", () => {
    expect(cleanDoubleSlashes()).toBe("");
  });
});

describe("cleanDoubleSlashes preserves query and fragment", () => {
  const tests = [
    { input: "/a//b#x//y", out: "/a/b#x//y" },
    { input: "/a//b?x//y", out: "/a/b?x//y" },
    { input: "/a//b?x//y#z//w", out: "/a/b?x//y#z//w" },
    { input: "/a//b?x=1//2&y=3", out: "/a/b?x=1//2&y=3" },
    { input: "http://foo.com//path//x?q//v#h//h", out: "http://foo.com/path/x?q//v#h//h" },
  ];

  it.each(tests)("$input", (t) => {
    expect(cleanDoubleSlashes(t.input)).toBe(t.out);
  });
});
