import { describe, expect, it } from "@effect/vitest";
import { Array, Option } from "effect";

import {
  isScriptProtocol,
  parseAuth,
  parseFilename,
  parseHost,
  parseURL,
  stringifyParsedURL,
} from "../src";
import type { ParsedURL } from "../src";

const none = () => Option.none();

const parsed = (parts: Partial<ParsedURL> = {}) => ({
  auth: none(),
  hash: "",
  host: none(),
  pathname: "",
  protocol: none(),
  search: "",
  ...parts,
});

describe("parseURL", () => {
  const tests = [
    { input: "//test", out: parsed({ host: Option.some("test") }) },
    {
      input: "https://test.com",
      out: parsed({ host: Option.some("test.com"), protocol: Option.some("https:") }),
    },
    {
      input: "http://test.com?foo=bar",
      out: parsed({
        host: Option.some("test.com"),
        protocol: Option.some("http:"),
        search: "?foo=bar",
      }),
    },
    { input: "/test", out: parsed({ pathname: "/test" }) },
    {
      input: "file:///home/user",
      out: parsed({
        host: Option.some(""),
        pathname: "/home/user",
        protocol: Option.some("file:"),
      }),
    },
    {
      input: "file:///C:/home/user",
      out: parsed({
        host: Option.some(""),
        pathname: "C:/home/user",
        protocol: Option.some("file:"),
      }),
    },
    {
      input: "https://test.com/t:est",
      out: parsed({
        host: Option.some("test.com"),
        pathname: "/t:est",
        protocol: Option.some("https:"),
      }),
    },
    {
      input: String.raw`https://host.name\@foo.bar/meme3.php?url=http://0.0.0.0/2.svg`,
      out: parsed({
        host: Option.some("host.name"),
        pathname: "/@foo.bar/meme3.php",
        protocol: Option.some("https:"),
        search: "?url=http://0.0.0.0/2.svg",
      }),
    },
    {
      input: "javascript:alert('hello')",
      out: parsed({ pathname: "alert('hello')", protocol: Option.some("javascript:") }),
    },
    {
      input: "\0javascrIpt:alert('hello')",
      out: parsed({ pathname: "alert('hello')", protocol: Option.some("javascript:") }),
    },
    {
      input: "https://domain.test:3000#owo",
      out: parsed({
        hash: "#owo",
        host: Option.some("domain.test:3000"),
        protocol: Option.some("https:"),
      }),
    },
    {
      input: "Https://domain.test:3000#owo",
      out: parsed({
        hash: "#owo",
        host: Option.some("domain.test:3000"),
        protocol: Option.some("https:"),
      }),
    },
    {
      input: "data:image/png;base64,aaa//bbbbbb/ccc",
      out: parsed({
        pathname: "image/png;base64,aaa//bbbbbb/ccc",
        protocol: Option.some("data:"),
      }),
    },
    {
      input: "blob:https://video_url",
      out: parsed({ pathname: "https://video_url", protocol: Option.some("blob:") }),
    },
    {
      input: "\0https://invalid.com",
      out: parsed({ host: Option.some("invalid.com"), protocol: Option.some("https:") }),
    },
    {
      input: "\0javascript:alert('hello')",
      out: parsed({ pathname: "alert('hello')", protocol: Option.some("javascript:") }),
    },
    {
      input: "java\tscript:alert('hello')",
      out: parsed({ pathname: "alert('hello')", protocol: Option.some("javascript:") }),
    },
    {
      input: "java\nscript:alert(1)",
      out: parsed({ pathname: "alert(1)", protocol: Option.some("javascript:") }),
    },
    {
      input: "JAVA\tSCRIPT:alert(1)",
      out: parsed({ pathname: "alert(1)", protocol: Option.some("javascript:") }),
    },
    {
      input: "vb\tscript:msgbox 1",
      out: parsed({ pathname: "msgbox 1", protocol: Option.some("vbscript:") }),
    },
    {
      input: "da\tta:text/html,x",
      out: parsed({ pathname: "text/html,x", protocol: Option.some("data:") }),
    },
    {
      input: "bl\tob:https://video_url",
      out: parsed({ pathname: "https://video_url", protocol: Option.some("blob:") }),
    },
  ];

  it.each(tests)("$input", (t) => {
    expect(parseURL(t.input)).toStrictEqual(t.out);
  });

  it("hasProtocol and isScriptProtocol agree on tampered javascript scheme", () => {
    const tampered = "java\tscript:alert(1)";
    const { protocol } = parseURL(tampered);

    expect(protocol).toStrictEqual(Option.some("javascript:"));
    expect(Option.map(protocol, isScriptProtocol)).toStrictEqual(Option.some(true));
  });

  describe("scheme validation (WHATWG/RFC 3986)", () => {
    it("rejects digit-leading schemes (protocol slot absent from the shape)", () => {
      const r = parseURL("123://foo.com/x");

      expect(r.pathname + r.search + r.hash).toBe("123://foo.com/x");
      expect(r.protocol).toStrictEqual(none());
    });

    it("accepts alpha-leading schemes with digits/plus/dot/minus", () => {
      expect(parseURL("h2c://x/y").protocol).toStrictEqual(Option.some("h2c:"));
      expect(parseURL("git+ssh://x/y").protocol).toStrictEqual(Option.some("git+ssh:"));
      expect(parseURL("coap.tcp://x/y").protocol).toStrictEqual(Option.some("coap.tcp:"));
      expect(parseURL("x-scheme://x/y").protocol).toStrictEqual(Option.some("x-scheme:"));
    });
  });

  describe("backslash normalization gated to special schemes", () => {
    it("normalizes `\\\\` to `/` for http (special)", () => {
      expect(parseURL(String.raw`http://a\b`).host).toStrictEqual(Option.some("a"));
    });

    it("normalizes `\\\\` to `/` for https, ws, wss, ftp, file (special)", () => {
      expect(parseURL(String.raw`https://a\b`).host).toStrictEqual(Option.some("a"));
      expect(parseURL(String.raw`ws://a\b`).host).toStrictEqual(Option.some("a"));
      expect(parseURL(String.raw`wss://a\b`).host).toStrictEqual(Option.some("a"));
      expect(parseURL(String.raw`ftp://a\b`).host).toStrictEqual(Option.some("a"));
      expect(parseURL(String.raw`file://a\b`).host).toStrictEqual(Option.some("a"));
    });

    it("preserves `\\` for non-special schemes (git, custom, etc.)", () => {
      expect(parseURL(String.raw`git://a\b`).host).toStrictEqual(Option.some(String.raw`a\b`));
      expect(parseURL(String.raw`ssh://a\b`).host).toStrictEqual(Option.some(String.raw`a\b`));
      expect(parseURL(String.raw`custom+x://a\b`).host).toStrictEqual(Option.some(String.raw`a\b`));
    });
  });

  describe("several @: userinfo terminates at LAST @ before path", () => {
    it("resolves host to the true host after multi-@", () => {
      const r = parseURL("http://foo@bar@example.com/x");

      expect(r.host).toStrictEqual(Option.some("example.com"));
      expect(r.auth).toStrictEqual(Option.some("foo%40bar"));
      expect(r.pathname).toBe("/x");
    });

    it("preserves single-@ userinfo (regression control)", () => {
      const r = parseURL("http://a@b.com/x");

      expect(r.host).toStrictEqual(Option.some("b.com"));
      expect(r.auth).toStrictEqual(Option.some("a"));
      expect(r.pathname).toBe("/x");
    });

    it("keeps @ in the path (no authority @) untouched", () => {
      const r = parseURL("http://foo/@bar/baz");

      expect(r.host).toStrictEqual(Option.some("foo"));
      expect(r.auth).toStrictEqual(none());
      expect(r.pathname).toBe("/@bar/baz");
    });

    it("ignores @ that appears only after a path terminator", () => {
      const r = parseURL("http://foo.com/?x=a@b#c@d");

      expect(r.host).toStrictEqual(Option.some("foo.com"));
      expect(r.auth).toStrictEqual(none());
    });

    const hosts = ["example.com", "10.0.0.1", "a.b.c.d", "localhost"];

    const userinfos = [
      "u@v",
      "u@v@w",
      "%40u@v",
      "u:p@x",
      "u@v:p",
      "@only",
      "a@b@c@d",
      "user@name:pass@word",
      "x@y%40z",
      "trailing@",
    ];

    const tails = ["/p", "/p?q=1", "/p#f", ""];

    const cases = Array.flatMap(hosts, (h) =>
      Array.flatMap(userinfos, (u) =>
        Array.map(tails, (t) => ({
          h,
          url: `http://${u}@${h}${t}`,
        }))
      )
    );

    it.each(cases)("host resolves to $h for $url", (c) => {
      expect(parseURL(c.url).host).toStrictEqual(Option.some(c.h));
    });
  });

  describe("opaque-scheme URIs (mailto:, tel:, urn:, http:foo, sms:)", () => {
    it("populates protocol and pathname for mailto:", () => {
      expect(parseURL("mailto:a@b.com")).toStrictEqual(
        parsed({ pathname: "a@b.com", protocol: Option.some("mailto:") })
      );
    });

    it("populates protocol and pathname for tel:", () => {
      expect(parseURL("tel:+1-555-1234")).toStrictEqual(
        parsed({ pathname: "+1-555-1234", protocol: Option.some("tel:") })
      );
    });

    it("populates protocol and pathname for urn: (opaque-part may contain colons)", () => {
      expect(parseURL("urn:isbn:0451450523")).toStrictEqual(
        parsed({ pathname: "isbn:0451450523", protocol: Option.some("urn:") })
      );
    });

    it("populates protocol and pathname for sms:", () => {
      expect(parseURL("sms:+15551234")).toStrictEqual(
        parsed({ pathname: "+15551234", protocol: Option.some("sms:") })
      );
    });

    it("treats scheme-without-slash as opaque (http:foo)", () => {
      expect(parseURL("http:foo")).toStrictEqual(
        parsed({ pathname: "foo", protocol: Option.some("http:") })
      );
    });

    it("splits query and fragment from opaque-part when present", () => {
      expect(parseURL("mailto:a@b.com?subject=hi#frag")).toStrictEqual(
        parsed({
          hash: "#frag",
          pathname: "a@b.com",
          protocol: Option.some("mailto:"),
          search: "?subject=hi",
        })
      );
    });

    it("regression: http://foo still hits the hierarchical branch (host = 'foo')", () => {
      expect(parseURL("http://foo")).toStrictEqual(
        parsed({ host: Option.some("foo"), protocol: Option.some("http:") })
      );
    });

    it("data: keeps its protocol and pathname", () => {
      const r = parseURL("data:text/plain,x");

      expect(r.protocol).toStrictEqual(Option.some("data:"));
      expect(r.pathname).toBe("text/plain,x");
      expect(r.host).toStrictEqual(none());
    });

    const opaqueRoundtrips = [
      "mailto:a@b.com",
      "tel:+1-555-1234",
      "urn:isbn:0451450523",
      "sms:+15551234",
      "http:foo",
      "data:text/plain,x",
      "mailto:a@b.com?subject=hi#frag",
    ];

    it.each(opaqueRoundtrips)("round-trip: stringifyParsedURL(parseURL(%s)) === input", (url) => {
      expect(stringifyParsedURL(parseURL(url))).toBe(url);
    });
  });

  it("adds the default protocol only when the input has none", () => {
    expect(parseURL("a.com/x", "https://")).toStrictEqual(parseURL("https://a.com/x"));
    expect(parseURL("http://a.com/x", "https://")).toStrictEqual(parseURL("http://a.com/x"));
  });

  describe("host and protocol presence", () => {
    it("has a host exactly when it has an authority", () => {
      expect(parseURL("///x").host).toStrictEqual(Option.some("x"));
      expect(parseURL("http:///x").host).toStrictEqual(Option.some("x"));
      expect(parseURL("file:///x").host).toStrictEqual(Option.some(""));
      expect(parseURL("file:/x").host).toStrictEqual(none());
    });

    it.each(["/x", "x", "?a"])("has no protocol or host on relative input %s", (input) => {
      expect(parseURL(input).protocol).toStrictEqual(none());
      expect(parseURL(input).host).toStrictEqual(none());
    });
  });
});

describe("parseHost", () => {
  const tests = [
    {
      input: "localhost:3000",
      out: { hostname: "localhost", port: Option.some("3000") },
    },
    { input: "google.com", out: { hostname: "google.com", port: none() } },
  ];

  it.each(tests)("$input", (t) => {
    expect(parseHost(t.input)).toStrictEqual(t.out);
  });
});

describe("parseFilename", () => {
  const tests = [
    { input: ["/path/to/filename.ext", false], out: Option.some("filename.ext") },
    { input: ["/path/to/.hidden-file", false], out: Option.some(".hidden-file") },
    { input: ["/path/to/dir/", false], out: none() },
    { input: [".", false], out: Option.some(".") },
    { input: ["/", false], out: none() },
    { input: ["", false], out: none() },
    {
      input: ["http://example.com/path/to/filename.ext", false],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext?query=true", false],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext#hash", false],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext?query=true#hash", false],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext/?query=true#hash", false],
      out: none(),
    },
    { input: ["http://example.com/path/to/dir/", false], out: none() },
    {
      input: ["http://example.com/path/to/dir/?query=true#hash", false],
      out: none(),
    },
    { input: ["http://example.com/path/to/dir/#hash", false], out: none() },
    { input: ["http://example.com", false], out: none() },
    {
      input: ["ftp://example.com/path/to/filename.ext", false],
      out: Option.some("filename.ext"),
    },
    { input: ["file:///path/to/filename.ext", false], out: Option.some("filename.ext") },
    { input: ["/path/to/filename.ext", true], out: Option.some("filename.ext") },
    { input: ["/path/to/.hidden-file", true], out: none() },
    { input: ["/path/to/dir/", true], out: none() },
    { input: [".", true], out: none() },
    { input: ["/", true], out: none() },
    { input: ["", true], out: none() },
    {
      input: ["http://example.com/path/to/filename.ext", true],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext?query=true", true],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext#hash", true],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext?query=true#hash", true],
      out: Option.some("filename.ext"),
    },
    {
      input: ["http://example.com/path/to/filename.ext/?query=true#hash", true],
      out: none(),
    },
    { input: ["http://example.com/path/to/dir/", true], out: none() },
    {
      input: ["http://example.com/path/to/dir/?query=true#hash", true],
      out: none(),
    },
    { input: ["http://example.com/path/to/dir/#hash", true], out: none() },
    { input: ["http://example.com", true], out: none() },
    {
      input: ["ftp://example.com/path/to/filename.ext", true],
      out: Option.some("filename.ext"),
    },
    { input: ["file:///path/to/filename.ext", true], out: Option.some("filename.ext") },
    { input: ["/path/to/filename.ext/", true], out: none() },
    { input: ["/path/to/dir/../filename.ext", true], out: Option.some("filename.ext") },
    { input: ["/path/to/dir/../filename.ext/", true], out: none() },
  ] as const;

  it("works", () => {
    expect(parseFilename("/path/to/filename.ext")).toStrictEqual(Option.some("filename.ext"));
  });

  it.each(tests)("$input", (t) => {
    expect(parseFilename(t.input[0], { strict: t.input[1] })).toStrictEqual(t.out);
  });
});

describe("parseAuth", () => {
  it("splits username and password on the first colon", () => {
    expect(parseAuth("user:pass")).toStrictEqual({
      password: "pass",
      username: "user",
    });
  });

  it("returns an empty password when there is no colon", () => {
    expect(parseAuth("user")).toStrictEqual({
      password: "",
      username: "user",
    });
  });

  it("returns empty username and password for an empty string", () => {
    expect(parseAuth("")).toStrictEqual({
      password: "",
      username: "",
    });
  });

  it("preserves colons in the password (RFC 3986 §3.2.1 — first colon splits)", () => {
    expect(parseAuth("user:pa:ss")).toStrictEqual({
      password: "pa:ss",
      username: "user",
    });
  });

  it("handles a leading colon (empty username, non-empty password)", () => {
    expect(parseAuth(":pw")).toStrictEqual({
      password: "pw",
      username: "",
    });
  });

  it("handles a trailing colon (username, empty password)", () => {
    expect(parseAuth("user:")).toStrictEqual({
      password: "",
      username: "user",
    });
  });

  it("handles multiple consecutive colons in the password", () => {
    expect(parseAuth("u::::p")).toStrictEqual({
      password: ":::p",
      username: "u",
    });
  });
});

describe("parseHost — IPv6", () => {
  it("parses a non-IPv6 host:port (control — non-IPv6 fast path)", () => {
    expect(parseHost("example.com:8080")).toStrictEqual({
      hostname: "example.com",
      port: Option.some("8080"),
    });
  });

  it("parses [::1]:8080 as hostname='[::1]' + port='8080'", () => {
    expect(parseHost("[::1]:8080")).toStrictEqual({
      hostname: "[::1]",
      port: Option.some("8080"),
    });
  });

  it("parses [::1] with no port", () => {
    expect(parseHost("[::1]")).toStrictEqual({
      hostname: "[::1]",
      port: none(),
    });
  });

  it("parses [2001:db8::1]:443", () => {
    expect(parseHost("[2001:db8::1]:443")).toStrictEqual({
      hostname: "[2001:db8::1]",
      port: Option.some("443"),
    });
  });

  it("parses the unspecified address [::]", () => {
    expect(parseHost("[::]")).toStrictEqual({
      hostname: "[::]",
      port: none(),
    });
  });

  it("preserves the raw input for a malformed unclosed bracket", () => {
    expect(parseHost("[::1")).toStrictEqual({
      hostname: "[::1",
      port: none(),
    });
  });

  it("returns no port for [::1]: with an empty port segment", () => {
    expect(parseHost("[::1]:")).toStrictEqual({
      hostname: "[::1]",
      port: none(),
    });
  });

  it("decodes percent-encoded IPv6 zone ID in the parsed host", () => {
    expect(parseHost("[fe80::1%25eth0]:80")).toStrictEqual({
      hostname: "[fe80::1%eth0]",
      port: Option.some("80"),
    });
  });
});

describe("parseHost — a port is digits only", () => {
  it("well-formed host:port unchanged", () => {
    expect(parseHost("foo.com:80")).toStrictEqual({
      hostname: "foo.com",
      port: Option.some("80"),
    });
  });

  it("bare host unchanged", () => {
    expect(parseHost("foo.com")).toStrictEqual({
      hostname: "foo.com",
      port: none(),
    });
  });

  it("port with non-numeric suffix no longer silently truncates", () => {
    expect(parseHost("foo.com:80abc")).toStrictEqual({
      hostname: "foo.com:80abc",
      port: none(),
    });
  });

  it("empty port suffix returns hostname alone", () => {
    expect(parseHost("foo.com:")).toStrictEqual({
      hostname: "foo.com",
      port: none(),
    });
  });
});

describe("parseURL — protocol-relative round-trip", () => {
  it("stringifyParsedURL preserves the leading // authority marker", () => {
    const input = "//cdn.example.com/a?x=1#h";

    expect(stringifyParsedURL(parseURL(input))).toBe(input);
  });
});

describe("parseURL — IPv6 round-trip", () => {
  it("stringifyParsedURL(parseURL(x)) === x for a bracketed IPv6 URL with port", () => {
    const input = "http://[::1]:8080/x";

    expect(stringifyParsedURL(parseURL(input))).toBe(input);
  });

  it("stringifyParsedURL(parseURL(x)) === x for a bracketed IPv6 URL without port", () => {
    const input = "http://[::1]/x";

    expect(stringifyParsedURL(parseURL(input))).toBe(input);
  });

  it("stringifyParsedURL(parseURL(x)) === x for a full IPv6 URL with port", () => {
    const input = "https://[2001:db8::1]:443/api?q=1#top";

    expect(stringifyParsedURL(parseURL(input))).toBe(input);
  });
});

describe("whole-input tab/newline strip (WHATWG step 1)", () => {
  it(String.raw`strips \t from host`, () => {
    expect(parseURL("http://a\t.b/").host).toStrictEqual(Option.some("a.b"));
  });

  it(String.raw`strips \n from host`, () => {
    expect(parseURL("http://a\n.b/").host).toStrictEqual(Option.some("a.b"));
  });

  it(String.raw`strips \r from host`, () => {
    expect(parseURL("http://a\r.b/").host).toStrictEqual(Option.some("a.b"));
  });

  it(String.raw`strips \t from pathname`, () => {
    expect(parseURL("http://a.b/foo\tbar").pathname).toBe("/foobar");
  });

  it(String.raw`strips \t from query`, () => {
    expect(parseURL("http://a.b/?x=1\t2").search).toBe("?x=12");
  });

  it(String.raw`strips \t from fragment`, () => {
    expect(parseURL("http://a.b/#foo\tbar").hash).toBe("#foobar");
  });

  it(String.raw`strips \t from scheme (dangerous-scheme fast path unchanged)`, () => {
    expect(parseURL("java\nscript:alert(1)").protocol).toStrictEqual(Option.some("javascript:"));
  });
});

describe("parseFilename edge cases", () => {
  const cases = [
    ["filename.ext", undefined, Option.some("filename.ext")],
    ["filename.ext", { strict: true }, Option.some("filename.ext")],
    ["/filename.ext", undefined, Option.some("filename.ext")],
    ["/a/b.ext", undefined, Option.some("b.ext")],
    ["/a/b.ext", { strict: true }, Option.some("b.ext")],
    ["a/b.ext", undefined, Option.some("b.ext")],
    ["a/b.ext", { strict: true }, Option.some("b.ext")],
    ["no-ext", undefined, Option.some("no-ext")],
    ["no-ext", { strict: true }, none()],
    ["", undefined, none()],
    ["/", undefined, none()],
  ] as const;

  it.each(cases)("%j, %j", (input, opts, expected) => {
    expect(parseFilename(input, opts)).toStrictEqual(expected);
  });
});
