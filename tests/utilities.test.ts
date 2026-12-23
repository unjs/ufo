import { describe, expect, it } from "@effect/vitest";
import { Option, Result } from "effect";

import {
  InvalidDelimiters,
  InvalidPort,
  MissingPathParameter,
  PathTraversal,
  hasProtocol,
  isRelative,
  isScriptProtocol,
  isSpecialScheme,
  parsePath,
  parseURL,
  stringifyParsedURL,
  withFragment,
  withHost,
  withHttp,
  withHttps,
  withPathParameters,
  withPort,
  withProtocol,
  withoutAuth,
  withoutFragment,
  withoutHost,
  withoutPort,
  withoutProtocol,
  withoutQuery,
} from "../src";
import type { ParsedURL } from "../src";

describe("hasProtocol", () => {
  const tests = [
    { input: "//", out: [false, false, false] },
    { input: "///", out: [false, false, false] },
    { input: "C:/test", out: [false, false, false] },
    { input: "/test", out: [false, false, false] },
    { input: "custom:/", out: [true, true, true] },
    { input: "https://", out: [true, true, true] },
    { input: "https://test.com", out: [true, true, true] },
    { input: "file:///home/user", out: [true, true, true] },
    { input: String.raw`https:\/foo.com`, out: [true, true, true] },
    { input: "tel:", out: [true, false, true] },
    { input: "javascript:alert(true)", out: [true, false, true] },
    { input: " javascript:alert(true)", out: [true, false, true] },
    { input: "\0javascript:alert(true)", out: [true, false, true] },
    { input: "\0https://", out: [true, true, true] },
    { input: "tel:123456", out: [true, false, true] },
    { input: "mailto:support@example.com", out: [true, false, true] },
    { input: "//test.com", out: [false, false, true] },
    { input: "///test.com", out: [false, false, true] },
    { input: "/\t//test.com", out: [false, false, true] },
    { input: String.raw`/\/test.com`, out: [false, false, true] },
    { input: String.raw`/\localhost//`, out: [false, false, true] },
    { input: "java\tscript:alert(1)", out: [true, false, true] },
    { input: "java\nscript:alert(1)", out: [true, false, true] },
    { input: "java\rscript:alert(1)", out: [true, false, true] },
    { input: "JAVA\tSCRIPT:alert(1)", out: [true, false, true] },
    { input: "vb\tscript:alert(1)", out: [true, false, true] },
    { input: "da\tta:text/html,x", out: [true, false, true] },
    { input: "bl\tob:x", out: [true, false, true] },
    { input: "ht\ttp://example.com", out: [true, true, true] },
    { input: "java\vscript:alert(1)", out: [false, false, false] },
    { input: "java\fscript:alert(1)", out: [false, false, false] },
    { input: "java\u00A0script:alert(1)", out: [false, false, false] },
    { input: "123://foo.com", out: [false, false, false] },
    { input: "1abc://foo.com", out: [false, false, false] },
    { input: "a2c://foo.com", out: [true, true, true] },
    { input: "+abc://foo.com", out: [false, false, false] },
  ];

  it.each(tests)("$input", (t) => {
    const [withDefault, withStrict, withAcceptRelative] = t.out;

    expect(hasProtocol(t.input)).toBe(withDefault);
    expect(hasProtocol(t.input, { strict: true })).toBe(withStrict);
    expect(hasProtocol(t.input, { acceptRelative: true })).toBe(withAcceptRelative);
  });

  it("accepts multi-character schemes (non-strict)", () => {
    expect(hasProtocol("s3://bucket")).toBe(true);
    expect(hasProtocol("ws://host")).toBe(true);
    expect(hasProtocol("a://foo")).toBe(false);
  });

  it("accepts multi-character schemes (strict)", () => {
    expect(hasProtocol("s3://bucket", { strict: true })).toBe(true);
    expect(hasProtocol("ws://host", { strict: true })).toBe(true);
  });

  it("still rejects zero-length scheme", () => {
    expect(hasProtocol("://foo", { strict: true })).toBe(false);
    expect(hasProtocol(":foo", { strict: true })).toBe(false);
  });
});

describe("isScriptProtocol", () => {
  const tests = [
    { input: "blob:", out: true },
    { input: "data:", out: true },
    { input: "javascript:", out: true },
    { input: "javaScript:", out: true },
    { input: "vbscript:", out: true },
    { input: "\0vbscript:", out: true },
    { input: "java\tscript:", out: true },
    { input: "java\nscript:", out: true },
    { input: "java\rscript:", out: true },
    { input: "JAVA\tSCRIPT:", out: true },
    { input: "vb\tscript:", out: true },
    { input: "da\tta:", out: true },
    { input: "bl\tob:", out: true },
    { input: " \tjavascript:", out: true },
    { input: "javascript:alert(1)", out: true },
    { input: " java\tscript:alert(1)", out: true },
    { input: "data:text/html,hello", out: true },
    { input: "javascript", out: true },
    { input: "javascripts:", out: false },
    { input: "https://a.com/javascript:", out: false },
    { input: "ht\ttp:", out: false },
    { input: "htt\nps:", out: false },
    { input: "ma\tilto:", out: false },
  ];

  it.each(tests)("$input", (t) => {
    expect(isScriptProtocol(t.input)).toBe(t.out);
  });

  it("returns false for missing or empty protocol", () => {
    expect(isScriptProtocol()).toBe(false);
    expect(isScriptProtocol("")).toBe(false);
  });
});

describe("isSpecialScheme", () => {
  it.each([
    { input: "http", out: true },
    { input: "https:", out: true },
    { input: "file:", out: true },
    { input: "mailto:", out: false },
    { input: "javascript:", out: false },
    { input: "", out: false },
    { input: undefined, out: false },
  ])("$input", ({ input, out }) => {
    expect(isSpecialScheme(input)).toBe(out);
  });
});

describe("isRelative", () => {
  const tests = [
    { input: "/", out: false },
    { input: ".//", out: true },
    { input: "../test", out: true },
    { input: "https://", out: false },
  ];

  it.each(tests)("$input", (t) => {
    expect(isRelative(t.input)).toBe(t.out);
  });
});

describe("stringifyParsedURL", () => {
  const stringTests = [
    { input: ".#hash", out: ".#hash" },
    { input: ".?foo=123", out: ".?foo=123" },
    { input: "./?foo=123#hash", out: "./?foo=123#hash" },
    { input: "/test?query=123#hash", out: "/test?query=123#hash" },
    { input: "test?query=123#hash", out: "test?query=123#hash" },
    { input: "/%c", out: "/%c" },
    { input: "/%", out: "/%" },
    // `parsePath` has no host, so this is a path. It must not come back as the host `test.com`.
    { input: "//test.com", out: "/test.com" },
    {
      input: "http://foo.com/test?query=123#hash",
      out: "http://foo.com/test?query=123#hash",
    },
    { input: "http://localhost:3000", out: "http://localhost:3000" },
    {
      input: "http://my_email%40gmail.com:password@www.my_site.com",
      out: "http://my_email%40gmail.com:password@www.my_site.com",
    },
    {
      input: "/test?query=123,123#hash, test",
      out: "/test?query=123,123#hash, test",
    },
  ];

  const objectTests: { input: Partial<ParsedURL>; out: string }[] = [
    { input: { host: Option.some("google.com") }, out: "//google.com" },
    {
      input: { host: Option.some("google.com"), protocol: Option.some("https:") },
      out: "https://google.com",
    },
    {
      input: { auth: Option.some("u:p"), host: Option.some("a.com") },
      out: "//u:p@a.com",
    },
  ];

  it.each(stringTests)("$input", (t) => {
    expect(stringifyParsedURL(parsePath(t.input))).toBe(t.out);
  });

  it.each(objectTests)("$input", (t) => {
    expect(stringifyParsedURL(t.input)).toBe(t.out);
  });
});

describe("withHttp", () => {
  const tests = [
    { input: "https://example.com", out: "http://example.com" },
    { input: "ftp://example.com/test?foo", out: "http://example.com/test?foo" },
    {
      input: "https://foo.com/test?query=123#hash",
      out: "http://foo.com/test?query=123#hash",
    },
    { input: "file:///home/user", out: "http:///home/user" },
    { input: "foo.bar.com", out: "http://foo.bar.com" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withHttp(t.input)).toBe(t.out);
  });
});

describe("withHttps", () => {
  const tests = [
    { input: "http://example.com", out: "https://example.com" },
    { input: "ftp://example.com/test?foo", out: "https://example.com/test?foo" },
    {
      input: "http://foo.com/test?query=123#hash",
      out: "https://foo.com/test?query=123#hash",
    },
    { input: "file:///home/user", out: "https:///home/user" },
    { input: "foo.bar.com", out: "https://foo.bar.com" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withHttps(t.input)).toBe(t.out);
  });
});

describe("withProtocol", () => {
  const tests = [
    { input: "example.com", out: "https://example.com", protocol: "https://" },
    { input: "//example.com", out: "https://example.com", protocol: "https://" },
    { input: "://example.com", out: "https://://example.com", protocol: "https://" },
    { input: "http://example.com", out: "https://example.com", protocol: "https://" },
    { input: "https://example.com", out: "http://example.com", protocol: "http://" },
    {
      input: "ftp://example.com/test?foo",
      out: "http://example.com/test?foo",
      protocol: "http://",
    },
    {
      input: "http://foo.com/test?query=123#hash",
      out: "ftp://foo.com/test?query=123#hash",
      protocol: "ftp://",
    },
    { input: "file:///home/user", out: "https:///home/user", protocol: "https://" },
    { input: "tel:1234567890", out: "skype:1234567890", protocol: "skype:" },
    { input: "tel://+1234567890", out: "callto://+1234567890", protocol: "callto://" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withProtocol(t.input, t.protocol)).toBe(t.out);
  });

  it("issue #237: preserves host when input is `hostname:port`", () => {
    expect(withProtocol("localhost:9000", "http://")).toBe("http://localhost:9000");
    expect(withProtocol("foo.com:8080/path", "https://")).toBe("https://foo.com:8080/path");
    expect(withProtocol("dev-host.local:3000/x", "http://")).toBe("http://dev-host.local:3000/x");
    expect(withProtocol("tel:1234567890", "skype:")).toBe("skype:1234567890");
    expect(withProtocol("mailto:foo@bar", "skype:")).toBe("skype:foo@bar");
  });
});

describe("withoutProtocol", () => {
  const tests = [
    { input: "http://example.com", out: "example.com" },
    { input: "https://example.com", out: "example.com" },
    { input: "ftp://example.com/test?foo", out: "example.com/test?foo" },
    {
      input: "http://foo.com/test?query=123#hash",
      out: "foo.com/test?query=123#hash",
    },
    { input: "file:///home/user", out: "/home/user" },
    { input: "tel:1234567890", out: "1234567890" },
    { input: "mailto:support@example.com", out: "support@example.com" },
    { input: "skype:1234567890", out: "1234567890" },
    { input: "callto://+1234567890", out: "+1234567890" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withoutProtocol(t.input)).toBe(t.out);
  });
});

describe("withFragment", () => {
  const tests = [
    { fragment: "foo", input: "https://example.com", out: "https://example.com#foo" },
    { fragment: "foo", input: "https://example.com#bar", out: "https://example.com#foo" },
    { fragment: "", input: "https://example.com", out: "https://example.com" },
    { fragment: "0", input: "https://example.com#bar", out: "https://example.com#0" },
    {
      fragment: "foo bar",
      input: "https://example.com#bar",
      out: "https://example.com#foo%20bar",
    },
    {
      fragment: "foo/bar",
      input: "https://example.com#bar",
      out: "https://example.com#foo/bar",
    },
    {
      fragment: "baz",
      input: "https://example.com?foo=bar",
      out: "https://example.com?foo=bar#baz",
    },
  ];

  it.each(tests)("$input + $fragment", (t) => {
    expect(withFragment(t.input, t.fragment)).toBe(t.out);
  });

  it("fast-path: appends '#hash' to normalized input", () => {
    expect(withFragment("https://a.com/b", "h")).toBe("https://a.com/b#h");
  });

  it("fast-path: replaces existing '#hash'", () => {
    expect(withFragment("https://a.com/b#old", "new")).toBe("https://a.com/b#new");
  });

  it("empty hash strips an existing fragment", () => {
    expect(withFragment("/foo#bar", "")).toBe("/foo");
    expect(withFragment("https://a.com/b#stale", "")).toBe("https://a.com/b");
    expect(withFragment("https://a.com/b#stale", "#")).toBe("https://a.com/b");
  });

  it("empty hash on input without fragment is a no-op", () => {
    const input = "https://a.com/b";

    expect(withFragment(input, "")).toBe(input);
    expect(withFragment(input, "#")).toBe(input);
  });

  it("changes nothing before the fragment", () => {
    expect(withFragment(String.raw`HTTP://example.com/a\b#old`, "new hash")).toBe(
      String.raw`HTTP://example.com/a\b#new%20hash`
    );
  });
});

describe("withoutFragment", () => {
  const tests = [
    { input: "https://example.com#foo", out: "https://example.com" },
    { input: "https://example.com", out: "https://example.com" },
    { input: "/foo#bar", out: "/foo" },
    { input: "/foo/#bar", out: "/foo/" },
    { input: "/foo?bar#baz", out: "/foo?bar" },
  ];

  it.each(tests)("$input", (t) => {
    expect(withoutFragment(t.input)).toBe(t.out);
  });

  it("fast-path: no '#' returns input identity", () => {
    const input = "https://a.com/b";

    expect(withoutFragment(input)).toBe(input);
  });

  it("fast-path: strips '#hash' from normalized input", () => {
    expect(withoutFragment("https://a.com/b#h")).toBe("https://a.com/b");
  });
});

describe("withoutHost", () => {
  const tests = [
    { input: "https://example.com", out: "/" },
    { input: "?foo=123#hash", out: "/?foo=123#hash" },
    { input: "?", out: "/?" },
    { input: "#foo", out: "/#foo" },
    { input: "https://example.com/test?foo=123#hash", out: "/test?foo=123#hash" },
    {
      input: "http://localhost:8000/media/search/movie?query=drive",
      out: "/media/search/movie?query=drive",
    },
  ];

  it.each(tests)("$input", (t) => {
    expect(withoutHost(t.input)).toBe(t.out);
  });

  it("fast-path: host-less input returned unchanged", () => {
    expect(withoutHost("/a/b")).toBe("/a/b");
  });

  it("slow-path: strips authority from full URL", () => {
    expect(withoutHost("https://a.com/b")).toBe("/b");
  });
});

describe("withHost", () => {
  it("replaces host on absolute URL", () => {
    expect(withHost("http://example.com/foo?x=1#h", "other.com")).toBe(
      "http://other.com/foo?x=1#h"
    );
  });

  it("replaces host including port; caller supplies port in the new host if wanted", () => {
    expect(withHost("http://user:pw@example.com:8080/x", "new.com")).toBe(
      "http://user:pw@new.com/x"
    );
    expect(withHost("http://user:pw@example.com:8080/x", "new.com:9090")).toBe(
      "http://user:pw@new.com:9090/x"
    );
  });

  it("no-op on relative input (does not synthesize scheme)", () => {
    expect(withHost("/only/path", "example.com")).toBe("/only/path");
    expect(withHost("?q=1", "example.com")).toBe("?q=1");
    expect(withHost("#h", "example.com")).toBe("#h");
    expect(withHost("foo", "example.com")).toBe("foo");
    expect(withHost("", "example.com")).toBe("");
  });

  it("an empty host changes nothing, because `http:///x` would name the host `x`", () => {
    expect(withHost("http://a.com/x", "")).toBe("http://a.com/x");
    expect(withHost("//a.com/x", "")).toBe("//a.com/x");
    expect(withHost("file:///x", "")).toBe("file:///x");
  });

  it("idempotent: withHost(withHost(x, h), h) === withHost(x, h)", () => {
    const once = withHost("http://a.com/x", "b.com");

    expect(withHost(once, "b.com")).toBe(once);
  });

  it("round-trips via parseURL", () => {
    expect(parseURL(withHost("http://a.com/x", "b.com")).host).toStrictEqual(Option.some("b.com"));
  });
});

describe("withPort", () => {
  it("sets port when absent", () => {
    expect(withPort("http://example.com/x", 8080)).toStrictEqual(
      Result.succeed("http://example.com:8080/x")
    );
  });

  it("replaces existing port", () => {
    expect(withPort("http://example.com:80/x", 443)).toStrictEqual(
      Result.succeed("http://example.com:443/x")
    );
  });

  it("accepts string port", () => {
    expect(withPort("http://example.com/x", "8080")).toStrictEqual(
      Result.succeed("http://example.com:8080/x")
    );
  });

  it("coerces leading-zero string port via `Number()`", () => {
    expect(withPort("http://example.com/x", "0080")).toStrictEqual(
      Result.succeed("http://example.com:80/x")
    );
  });

  it("preserves userinfo and IPv6 brackets", () => {
    expect(withPort("http://u:p@example.com/x", 8080)).toStrictEqual(
      Result.succeed("http://u:p@example.com:8080/x")
    );
    expect(withPort("http://[::1]/x", 8080)).toStrictEqual(Result.succeed("http://[::1]:8080/x"));
    expect(withPort("http://[::1]:80/x", 443)).toStrictEqual(Result.succeed("http://[::1]:443/x"));
  });

  it("no-op on relative input", () => {
    expect(withPort("/only/path", 8080)).toStrictEqual(Result.succeed("/only/path"));
  });

  it("rejects invalid ports — boundary values", () => {
    expect(withPort("http://a.com/", 0)).toStrictEqual(Result.fail(new InvalidPort({ port: 0 })));
    expect(withPort("http://a.com/", 65_536)).toStrictEqual(
      Result.fail(new InvalidPort({ port: 65_536 }))
    );
    expect(withPort("http://a.com/", -1)).toStrictEqual(Result.fail(new InvalidPort({ port: -1 })));
    expect(withPort("http://a.com/", 1.5)).toStrictEqual(
      Result.fail(new InvalidPort({ port: 1.5 }))
    );
    expect(withPort("http://a.com/", "abc")).toStrictEqual(
      Result.fail(new InvalidPort({ port: "abc" }))
    );
  });

  it("rejects empty string port", () => {
    expect(withPort("http://a.com/", "")).toStrictEqual(Result.fail(new InvalidPort({ port: "" })));
  });

  it("validates the port before looking at the input", () => {
    expect(withPort("/only/path", 0)).toStrictEqual(Result.fail(new InvalidPort({ port: 0 })));
  });

  it("no-op on opaque schemes with no authority slot", () => {
    expect(withPort("mailto:user@example.com", 8080)).toStrictEqual(
      Result.succeed("mailto:user@example.com")
    );
  });
});

describe("withoutPort", () => {
  it("strips port from absolute URL", () => {
    expect(withoutPort("http://example.com:8080/x")).toBe("http://example.com/x");
  });

  it("no-op when no port present", () => {
    expect(withoutPort("http://example.com/x")).toBe("http://example.com/x");
  });

  it("no-op on relative input", () => {
    expect(withoutPort("/relative/path")).toBe("/relative/path");
  });

  it("preserves IPv6 brackets", () => {
    expect(withoutPort("http://[::1]:8080/x")).toBe("http://[::1]/x");
  });

  it("idempotent", () => {
    const once = withoutPort("http://a.com:80/x");

    expect(withoutPort(once)).toBe(once);
  });

  it("no-op on opaque schemes with no host", () => {
    expect(withoutPort("mailto:user@example.com")).toBe("mailto:user@example.com");
  });
});

describe("withoutAuth", () => {
  it("strips user:pass@ userinfo", () => {
    expect(withoutAuth("http://user:pw@example.com/x")).toBe("http://example.com/x");
  });

  it("strips user-only userinfo", () => {
    expect(withoutAuth("http://user@example.com/x")).toBe("http://example.com/x");
  });

  it("no-op when no userinfo present", () => {
    expect(withoutAuth("http://example.com/x")).toBe("http://example.com/x");
  });

  it("no-op on relative input", () => {
    expect(withoutAuth("/relative/path")).toBe("/relative/path");
  });

  it("preserves port and IPv6", () => {
    expect(withoutAuth("http://u:p@[::1]:8080/x")).toBe("http://[::1]:8080/x");
  });

  it("idempotent", () => {
    const once = withoutAuth("http://u:p@a.com/x");

    expect(withoutAuth(once)).toBe(once);
  });
});

describe("withoutQuery", () => {
  it("no-query input is returned unchanged (identity)", () => {
    expect(withoutQuery("https://a.com/b")).toBe("https://a.com/b");
  });

  it("query-only: strip query, keep path", () => {
    expect(withoutQuery("https://a.com/b?x=1")).toBe("https://a.com/b");
  });

  it("query + fragment: strip query, keep fragment", () => {
    expect(withoutQuery("https://a.com/b?x=1#h")).toBe("https://a.com/b#h");
  });

  it("fragment-only input is returned unchanged (identity)", () => {
    expect(withoutQuery("https://a.com/b#h")).toBe("https://a.com/b#h");
  });

  it("empty input is returned unchanged (identity)", () => {
    expect(withoutQuery("")).toBe("");
  });

  it("relative path with query: strip query", () => {
    expect(withoutQuery("/foo?x=1")).toBe("/foo");
  });
});

/** Hides the literal, so that the parameters are not checked against the template. */
const wide = (text: string) => text;

describe("withPathParameters (issue #243)", () => {
  it("substitutes single-brace placeholders", () => {
    expect(withPathParameters("/api/users/{userId}", { userId: "abc" })).toStrictEqual(
      Result.succeed("/api/users/abc")
    );
  });

  it("substitutes multiple placeholders", () => {
    expect(
      withPathParameters("/users/{userId}/posts/{postId}", {
        postId: "hello",
        userId: "42",
      })
    ).toStrictEqual(Result.succeed("/users/42/posts/hello"));
  });

  it("accepts numeric values", () => {
    expect(withPathParameters("/n/{n}", { n: 42 })).toStrictEqual(Result.succeed("/n/42"));
  });

  it("percent-encodes reserved chars in values (via encodeParam)", () => {
    expect(withPathParameters("/x/{v}", { v: "a/b" })).toStrictEqual(Result.succeed("/x/a%2Fb"));
    expect(withPathParameters("/x/{v}", { v: "has space" })).toStrictEqual(
      Result.succeed("/x/has%20space")
    );
  });

  it("mustache double-brace via delimiters option", () => {
    expect(
      withPathParameters("/users/{{userId}}", { userId: "abc" }, { delimiters: ["{{", "}}"] })
    ).toStrictEqual(Result.succeed("/users/abc"));
  });

  it("trims placeholder whitespace before lookup", () => {
    expect(withPathParameters("/x/{ v }", { v: "y" })).toStrictEqual(Result.succeed("/x/y"));
  });

  it("missing placeholder: default is `Leave` (match kept verbatim)", () => {
    const template = wide("/x/{missing}");

    expect(withPathParameters(template, {})).toStrictEqual(Result.succeed("/x/{missing}"));
  });

  it("missing placeholder: onMissing='Empty' substitutes empty string", () => {
    expect(withPathParameters("/x/{a}/{b}", { a: "1" }, { onMissing: "Empty" })).toStrictEqual(
      Result.succeed("/x/1/")
    );
  });

  it("missing placeholder: onMissing='Fail' fails with the missing parameter", () => {
    const template = wide("/x/{missing}");

    expect(withPathParameters(template, {}, { onMissing: "Fail" })).toStrictEqual(
      Result.fail(new MissingPathParameter({ parameter: "missing", template }))
    );
  });

  it("rejects empty delimiter entries", () => {
    expect(withPathParameters("/x/{v}", { v: "y" }, { delimiters: ["", "}"] })).toStrictEqual(
      Result.fail(new InvalidDelimiters({ close: "}", open: "", reason: "Empty" }))
    );
  });

  it("rejects delimiter entries that are equal (open === close)", () => {
    expect(withPathParameters("/x/{v}", { v: "y" }, { delimiters: ["%", "%"] })).toStrictEqual(
      Result.fail(new InvalidDelimiters({ close: "%", open: "%", reason: "Identical" }))
    );
  });

  it("prototype pollution: __proto__ / constructor are not resolved from own props", () => {
    const protoTemplate = wide("/x/{__proto__}");
    const ctorTemplate = wide("/x/{constructor}");
    const prototypeTemplate = wide("/x/{prototype}");

    expect(withPathParameters(protoTemplate, {})).toStrictEqual(Result.succeed("/x/{__proto__}"));
    expect(withPathParameters(ctorTemplate, {})).toStrictEqual(Result.succeed("/x/{constructor}"));
    expect(withPathParameters(prototypeTemplate, {})).toStrictEqual(
      Result.succeed("/x/{prototype}")
    );
  });

  it("supports repeated calls with non-default delimiters", () => {
    const opts = { delimiters: ["{", "}"] } as const;

    expect(withPathParameters("/x/{v}/{w}", { v: "a/b", w: "c d" }, opts)).toStrictEqual(
      Result.succeed("/x/a%2Fb/c%20d")
    );
    expect(withPathParameters("/y/{v}", { v: "z" }, opts)).toStrictEqual(Result.succeed("/y/z"));
  });

  it("non-default delimiter without a matching close leaves the opener verbatim", () => {
    expect(withPathParameters("/x/{{v}", { v: "y" }, { delimiters: ["{{", "}}"] })).toStrictEqual(
      Result.succeed("/x/{{v}")
    );
  });

  it.each([
    ["/users/{id}/posts", { id: ".." }, "/users/../posts"],
    ["/users/{id}?x=1", { id: ".." }, "/users/..?x=1"],
    ["/users/{id}#x", { id: "." }, "/users/.#x"],
    ["/{a}{b}/c", { a: ".", b: "." }, "/../c"],
    ["/.{a}/c", { a: "." }, "/../c"],
    ["/%2{a}", { a: "e" }, "/%2e"],
    ["/{a/../b}/{c}", { "a/../b": "x", c: ".." }, "/x/.."],
    ["/{a}/{b}", { a: "", b: "evil.com" }, "//evil.com"],
    ["{a}", { a: "javascript:alert(1)" }, "javascript:alert(1)"],
    ["{a}//{b}", { a: "https:", b: "evil.com" }, "https://evil.com"],
    ["https://{a}/{b}", { a: "", b: "evil.com" }, "https:///evil.com"],
    ["https://good.com{a}", { a: "@evil.com" }, "https://good.com@evil.com"],
  ] as const)("%s with %o cannot leave the template", (template, parameters, path) => {
    expect(withPathParameters(wide(template), parameters)).toStrictEqual(
      Result.fail(new PathTraversal({ path, template }))
    );
  });

  it.each([
    ["/a/../{x}", { x: "b" }, "/a/../b"],
    ["/a/{x}", { x: "..." }, "/a/..."],
    ["/a/v{x}", { x: ".." }, "/a/v.."],
    ["/a?next={x}", { x: ".." }, "/a?next=.."],
    ["/a/{x}", { x: "%2e%2e" }, "/a/%252e%252e"],
    ["/a/{x}", { x: "me@a.com" }, "/a/me@a.com"],
    ["{x}://a.com", { x: "https" }, "https://a.com"],
    ["https://{x}:8080/a", { x: "a.com" }, "https://a.com:8080/a"],
  ] as const)("%s with %o is allowed", (template, parameters, path) => {
    expect(withPathParameters(wide(template), parameters)).toStrictEqual(Result.succeed(path));
  });

  it("own undefined values leave placeholders unchanged instead of stringifying undefined", () => {
    const parameters: Record<string, string | number> = {};
    Object.defineProperty(parameters, "v", { enumerable: true, value: undefined });
    const template = wide("/x/{v}");

    expect(withPathParameters(template, parameters)).toStrictEqual(Result.succeed("/x/{v}"));
  });

  it("linear time on adversarial unclosed-brace input (regression: CodeQL js/polynomial-redos)", () => {
    const template = wide(`${"{".repeat(100_000)}a`);

    expect(withPathParameters(template, {})).toStrictEqual(Result.succeed(template));
  });

  it("linear time on adversarial interleaved-brace input (regression: CodeQL js/polynomial-redos)", () => {
    const template = wide("{a".repeat(100_000));

    expect(withPathParameters(template, {})).toStrictEqual(Result.succeed(template));
  });

  it("empty placeholder `{}` is not a match (regex `+?` parity)", () => {
    expect(withPathParameters("/x/{}/y", {})).toStrictEqual(Result.succeed("/x/{}/y"));
    expect(withPathParameters("/x/{}/y", {}, { onMissing: "Fail" })).toStrictEqual(
      Result.succeed("/x/{}/y")
    );
  });

  it("nested `{` inside a placeholder name is kept up to the first `}`", () => {
    expect(withPathParameters("/x/{a{b}", { "a{b": "y" })).toStrictEqual(Result.succeed("/x/y"));
  });

  it("unclosed `{` leaves the remainder of the template verbatim", () => {
    expect(withPathParameters("/x/{unclosed", {})).toStrictEqual(Result.succeed("/x/{unclosed"));
    expect(withPathParameters("/x/{a}/{unclosed", { a: "1" })).toStrictEqual(
      Result.succeed("/x/1/{unclosed")
    );
  });
});
