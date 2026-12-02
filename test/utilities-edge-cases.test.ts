import { describe, expect, test } from "vitest";
import {
  hasProtocol,
  hasTrailingSlash,
  isEmptyURL,
  isScriptProtocol,
  joinRelativeURL,
  joinURL,
  resolveURL,
  withBase,
  withFragment,
  withoutBase,
  withoutLeadingSlash,
  withoutTrailingSlash,
  withTrailingSlash,
} from "../src";

describe("hasProtocol edge cases", () => {
  test("strict: a URL later in the input is not a protocol", () => {
    expect(
      hasProtocol("/redirect?to=http://example.com", { strict: true }),
    ).toBe(false);
  });

  test("acceptRelative: a double slash later in the path is not protocol-relative", () => {
    expect(hasProtocol("/foo//bar", { acceptRelative: true })).toBe(false);
  });
});

describe("isScriptProtocol edge cases", () => {
  const tests = [
    { input: "https:", out: false },
    { input: "xjavascript:", out: false },
    { input: "javascript:alert(1)", out: false },
  ];
  for (const t of tests) {
    test(t.input, () => {
      expect(isScriptProtocol(t.input)).toBe(t.out);
    });
  }
});

describe("trailing slash edge cases", () => {
  test("hasTrailingSlash: a slash inside the path is not trailing", () => {
    expect(hasTrailingSlash("/foo/bar", true)).toBe(false);
  });

  test("withoutTrailingSlash keeps the query", () => {
    expect(withoutTrailingSlash("/foo/?a=1", true)).toBe("/foo?a=1");
    expect(withoutTrailingSlash("?a=1", true)).toBe("?a=1");
  });

  test("withTrailingSlash keeps the query", () => {
    expect(withTrailingSlash("/path?query=true", true)).toBe(
      "/path/?query=true",
    );
  });

  test("a second ? inside the query is kept", () => {
    expect(withoutTrailingSlash("/foo/?a=1?b=2", true)).toBe("/foo?a=1?b=2");
    expect(withTrailingSlash("/foo?a=1?b=2", true)).toBe("/foo/?a=1?b=2");
  });
});

describe("leading slash edge cases", () => {
  test("withoutLeadingSlash of / is /", () => {
    expect(withoutLeadingSlash("/")).toBe("/");
  });
});

describe("base edge cases", () => {
  test("withBase keeps input that already starts with the base and a query", () => {
    expect(withBase("/foo?x=1", "/foo")).toBe("/foo?x=1");
  });

  test("withoutBase with an empty base returns the input", () => {
    expect(withoutBase("//example.com/x", "")).toBe("//example.com/x");
  });

  test("withoutBase keeps slashes in the query", () => {
    expect(withoutBase("/api?next=/home", "/api")).toBe("/?next=/home");
  });
});

describe("isEmptyURL", () => {
  const tests = [
    { input: "", out: true },
    { input: "/", out: true },
    { input: "/a", out: false },
  ];
  for (const t of tests) {
    test(JSON.stringify(t.input), () => {
      expect(isEmptyURL(t.input)).toBe(t.out);
    });
  }
});

describe("join edge cases", () => {
  test("joinURL keeps slashes inside a segment", () => {
    expect(joinURL("/a", "b/c")).toBe("/a/b/c");
  });

  test("joinRelativeURL resolves .. against the previous segment", () => {
    expect(joinRelativeURL("/a/b", "..")).toBe("/a");
    expect(joinRelativeURL("a/b", "..")).toBe("a");
  });

  test("joinRelativeURL resolves .. after a host", () => {
    expect(joinRelativeURL("http://a.com/b", "..")).toBe("http://a.com");
  });
});

describe("resolveURL edge cases", () => {
  test("ignores a / segment", () => {
    expect(resolveURL("http://example.com/foo", "/")).toBe(
      "http://example.com/foo",
    );
  });

  test("adds a query-only segment without touching the path", () => {
    expect(resolveURL("http://example.com/foo", "?x=1")).toBe(
      "http://example.com/foo?x=1",
    );
  });

  test("overrides the hash, but not with an empty #", () => {
    expect(resolveURL("http://example.com/foo", "#bar")).toBe(
      "http://example.com/foo#bar",
    );
    expect(resolveURL("http://example.com/foo#bar", "#")).toBe(
      "http://example.com/foo#bar",
    );
  });

  test("ignores an empty ? segment", () => {
    expect(resolveURL("http://example.com/foo", "?")).toBe(
      "http://example.com/foo",
    );
  });

  test("keeps the segment's query as written when the base has none", () => {
    expect(resolveURL("http://example.com/foo", "?q=a%20b")).toBe(
      "http://example.com/foo?q=a%20b",
    );
    expect(resolveURL("http://example.com/foo?", "?q=a%20b")).toBe(
      "http://example.com/foo?q=a%20b",
    );
  });
});

describe("withFragment edge cases", () => {
  test("an empty # leaves the fragment unchanged", () => {
    expect(withFragment("/foo#bar", "#")).toBe("/foo#bar");
  });
});
