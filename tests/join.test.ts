import { describe, expect, it } from "@effect/vitest";

import { joinRelativeURL, joinURL } from "../src";

const joinURLTests: readonly { input: readonly [string, ...string[]]; out: string }[] = [
  { input: ["/"], out: "/" },
  { input: ["", "./"], out: "./" },
  { input: ["./", "a"], out: "./a" },
  { input: ["./a", "./b"], out: "./a/b" },
  { input: ["/a"], out: "/a" },
  { input: ["a", "b"], out: "a/b" },
  { input: ["/", "/b"], out: "/b" },
  { input: ["a", "b/", "c"], out: "a/b/c" },
  { input: ["a", "b/", "/c"], out: "a/b/c" },
  { input: ["/", "./"], out: "/" },
  { input: ["/", "./foo"], out: "/foo" },
  { input: ["/", "./foo/"], out: "/foo/" },
  { input: ["/", "./foo", "bar"], out: "/foo/bar" },
  {
    input: ["https://google.com/", "./foo", "/bar"],
    out: "https://google.com/foo/bar",
  },
  {
    input: ["//google.com/", "./foo", "/bar"],
    out: "//google.com/foo/bar",
  },
];

describe("joinURL", () => {
  it.each(joinURLTests)("joinURL($input) === $out", (t) => {
    expect(joinURL(...t.input)).toBe(t.out);
  });
});

describe("joinRelativeURL", () => {
  const relativeTests: typeof joinURLTests = [
    ...joinURLTests,
    // Relative with ../
    { input: ["/a", "../b"], out: "/b" },
    { input: ["/a/b/c", "../../d"], out: "/a/d" },
    { input: ["/a", "../../d"], out: "/d" },
    { input: ["/a", ".././../d"], out: "/d" },
    { input: ["/a", "../../../d"], out: "/d" },
    { input: ["/a/b", "../../../d"], out: "/d" },
    { input: ["../a", "../b"], out: "../b" },
    { input: ["../a", "./../b"], out: "../b" },
    { input: ["../a", "./../../b"], out: "../../b" },
    { input: ["../a", "../../../b"], out: "../../../b" },
    { input: ["../a", "../../../../b"], out: "../../../../b" },
    { input: ["../a/", "../b"], out: "../b" },
    {
      input: ["https://google.com/", "../foo"],
      out: "https://google.com/foo",
    },
  ];

  it.each(relativeTests)("joinRelativeURL($input) === $out", (t) => {
    expect(joinRelativeURL(...t.input)).toBe(t.out);
  });
});

describe("joinURL — a leading '//' never becomes a host", () => {
  it("empty base + '//' segment: collapses leading '//' to '/'", () => {
    expect(joinURL("", "//attacker.com/x")).toBe("/attacker.com/x");
  });

  it("'/' base + '//' segment: collapses leading '//' to '/'", () => {
    expect(joinURL("/", "//attacker.com/x")).toBe("/attacker.com/x");
  });

  it("protocol-carrying base is unaffected (no regression)", () => {
    expect(joinURL("https://a.com", "b")).toBe("https://a.com/b");
  });

  it("protocol-relative base is preserved (caller's explicit intent)", () => {
    expect(joinURL("//google.com/", "./foo", "/bar")).toBe("//google.com/foo/bar");
  });

  it("escape hatch: { allowProtocolRelative: true } preserves '//'", () => {
    expect(joinURL("", "//attacker.com/x", { allowProtocolRelative: true })).toBe(
      "//attacker.com/x"
    );
  });
});
