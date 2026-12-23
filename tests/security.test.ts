import { describe, expect, it } from "@effect/vitest";
import { Option, Result } from "effect";

import {
  InvalidPort,
  cleanDoubleSlashes,
  encodeHost,
  encodeParam,
  encodeQueryValue,
  getQuery,
  hasProtocol,
  isSamePath,
  isScriptProtocol,
  joinRelativeURL,
  joinURL,
  normalizeURL,
  parseHost,
  parsePath,
  parseURL,
  resolveURL,
  stringifyParsedURL,
  withBase,
  withFragment,
  withHost,
  withLeadingSlash,
  withPort,
  withProtocol,
  withQuery,
  withoutAuth,
  withoutBase,
  withoutFragment,
  withoutHost,
  withoutPort,
  withoutProtocol,
  withoutQuery,
} from "../src";
import { UrlText } from "./generators";

describe("the host is the one a browser contacts", () => {
  it.each([
    String.raw`http:\\evil.com\a`,
    String.raw`\\evil.com`,
    String.raw`/\evil.com`,
    "/\t/evil.com",
    " //evil.com",
    "///evil.com/a",
    "http:///evil.com/a",
    "https:////evil.com",
    "\u0001http://evil.com",
    String.raw`//evil.com\@good.com`,
    String.raw`http://evil.com\@good.com`,
    "http://good.com@evil.com",
  ])("%j", (input) => {
    expect(new URL(input, "http://base.test").host).toBe("evil.com");
    expect(parseURL(input).host).toStrictEqual(Option.some("evil.com"));
  });

  it.prop("for every web URL that a browser accepts", [UrlText], ([text]) => {
    const input = `http://${text}`;
    const native = URL.parse(input);
    const name = Option.map(parseURL(input).host, (host) => parseHost(host).hostname);

    // An ASCII name is compared as it is; the browser rewrites any other name, and IP addresses.
    expect(
      native === null || !/^[a-z][a-z-]*$/u.test(native.hostname)
        ? Option.none()
        : Option.map(name, encodeHost)
    ).toStrictEqual(
      native === null || !/^[a-z][a-z-]*$/u.test(native.hostname)
        ? Option.none()
        : Option.some(native.hostname)
    );
  });
});

describe("a script URL is recognised as a browser recognises it", () => {
  it.each(["\u0001javascript:x", "\u001Fjavascript:x", "java\tscript:x", " JavaScript:x"])(
    "%j",
    (input) => {
      expect(new URL(input).protocol).toBe("javascript:");
      expect(parseURL(input).protocol).toStrictEqual(Option.some("javascript:"));
      expect(hasProtocol(input)).toBe(true);
      expect(isScriptProtocol(input.slice(0, -1))).toBe(true);
    }
  );
});

describe("a path never turns into another host", () => {
  it.each([
    { name: "joinURL, backslash", out: "/evil.com", url: joinURL("", String.raw`/\evil.com`) },
    { name: "joinURL, tab", out: "/evil.com", url: joinURL("", "/\t/evil.com") },
    { name: "joinURL, space", out: "/evil.com", url: joinURL("", " //evil.com") },
    { name: "withBase", out: "/evil.com", url: withBase(String.raw`/\evil.com`, "/") },
    { name: "withoutBase", out: "/evil.com", url: withoutBase(String.raw`/app/\evil.com`, "/app") },
    { name: "withoutHost", out: "/evil.com", url: withoutHost("http://a.com//evil.com") },
    { name: "joinRelativeURL", out: "/evil.com", url: joinRelativeURL("/", "//evil.com") },
    { name: "joinRelativeURL, ..", out: "//a.com/b", url: joinRelativeURL("//a.com", "../b") },
    { name: "resolveURL", out: "/evil.com", url: resolveURL("", "http://a.com//evil.com") },
    { name: "withoutProtocol", out: "evil.com", url: withoutProtocol("http:////evil.com") },
    {
      name: "stringifyParsedURL, no host",
      out: "/evil.com",
      url: stringifyParsedURL({ pathname: "//evil.com" }),
    },
    {
      name: "stringifyParsedURL, path without a slash",
      out: "http://a.com/.evil.com",
      url: stringifyParsedURL({
        host: Option.some("a.com"),
        pathname: ".evil.com",
        protocol: Option.some("http:"),
      }),
    },
    {
      name: "withHost cannot add a path or userinfo",
      out: "http://evil.com%2Fp%3Fq%23%40x/a",
      url: withHost("http://a.com/a", "evil.com/p?q#@x"),
    },
  ])("$name", ({ out, url }) => {
    expect(url).toBe(out);
  });
});

describe("normalizeURL keeps the meaning", () => {
  it.each([
    { input: "http://a.com/%2e%2E/x", out: "http://a.com/%2e%2E/x" },
    { input: "/a%252Fb", out: "/a%252Fb" },
    { input: "/a%2Fb", out: "/a%2Fb" },
    { input: "http://a.com%3A80/", out: "http://a.com%3A80/" },
    { input: "http://a%252Fb/", out: "http://a%252fb/" },
    { input: "http://É.com/", out: "http://xn--9ca.com/" },
    { input: "HTTP://A.COM/X", out: "http://a.com/X" },
    { input: "http://u:p ss@h/", out: "http://u:p%20ss@h/" },
    { input: "http://a%3Ab:c@h/", out: "http://a%3Ab:c@h/" },
    { input: "file:///a", out: "file:///a" },
    { input: "file:///C:/a", out: "file:///C:/a" },
    { input: "javascript:a('%27')", out: "javascript:a('%27')" },
  ])("$input", ({ input, out }) => {
    expect(normalizeURL(input)).toBe(out);
    expect(normalizeURL(out)).toBe(out);
  });
});

describe("nothing is lost", () => {
  it("a line separator does not end the URL", () => {
    expect(stringifyParsedURL(parseURL("http://a.com/\u2028x?y#z"))).toBe(
      "http://a.com/\u2028x?y#z"
    );
    expect(parsePath("a?b\nc#d\ne").hash).toBe("#d\ne");
  });

  it("a backslash in a query stays", () => {
    expect(getQuery(String.raw`http://a.com/?a=\b`)).toMatchObject({ a: String.raw`\b` });
  });

  it("a `?` in the fragment is not a query", () => {
    expect(withoutQuery("/#/page?x=1")).toBe("/#/page?x=1");
    expect(withoutQuery("/a?b#/page?x=1")).toBe("/a#/page?x=1");
  });

  it("encodeHost keeps everything after a second @", () => {
    expect(encodeHost("a@b@c")).toBe("a%40b%40c");
  });

  it("encodeParam round-trips text that looks encoded", () => {
    expect(encodeParam("%2F")).toBe("%252F");
  });

  it("the parts of a hand-made URL are separated", () => {
    expect(stringifyParsedURL({ hash: "h", pathname: "/a", search: "s" })).toBe("/a?s#h");
  });

  it("a URL without a host is not given one", () => {
    expect(withHost("mailto:a@b", "x.com")).toBe("mailto:a@b");
    expect(withHost("/a", "x.com")).toBe("/a");
  });
});

describe("one meaning per input", () => {
  it("a fragment may be given with its #", () => {
    expect(withFragment("/a", "#z")).toBe("/a#z");
  });

  it("withoutFragment changes nothing else", () => {
    expect(withoutFragment("HTTP://A.com/x#y")).toBe("HTTP://A.com/x");
  });

  it.each([" 80 ", "1e2", "0x50", "80.0", "+80", ""])("the port %j is not digits", (port) => {
    expect(withPort("http://a.com", port)).toStrictEqual(Result.fail(new InvalidPort({ port })));
  });

  it("an encoded slash is not a path separator", () => {
    expect(isSamePath("/a%2Fb", "/a/b")).toBe(false);
    expect(isSamePath("/%61", "/a")).toBe(true);
  });

  it("a scheme has no spaces or underscores", () => {
    expect(hasProtocol("a b:c")).toBe(false);
    expect(hasProtocol("a_b://c")).toBe(false);
  });

  it("a BigInt is a query value", () => {
    expect(encodeQueryValue(1n)).toBe("1");
  });

  it("an empty port is removed", () => {
    expect(withoutPort("http://a.com:/x")).toBe("http://a.com/x");
  });

  it("userinfo is removed behind backslashes", () => {
    expect(withoutAuth(String.raw`/\u:p@h/x`)).toBe("//h/x");
  });

  it("withProtocol replaces every way to start an authority", () => {
    expect(withProtocol(String.raw`/\a.com`, "https://")).toBe("https://a.com");
  });

  it("cleanDoubleSlashes keeps the scheme separator", () => {
    expect(cleanDoubleSlashes("http://a.com//b")).toBe("http://a.com/b");
  });

  it("a script URL has no query to change", () => {
    expect(withQuery("data:text/html,a?b", { c: 1 })).toBe("data:text/html,a?b");
  });
});

describe("relative input stays relative", () => {
  it.each([
    { out: "./javascript:alert(1)", url: normalizeURL("javascript%3Aalert(1)") },
    { out: "./javascript:x", url: normalizeURL("java%73cript:x") },
    { out: "./https://evil.com", url: normalizeURL("https%3A//evil.com") },
    { out: "./javascript:x", url: withoutHost("http:javascript:x") },
    { out: "./https://evil.com", url: withoutHost("x-y:https://evil.com") },
    { out: "./https://evil.com", url: joinRelativeURL("a", "../https://evil.com") },
    { out: "./javascript:x", url: joinRelativeURL("a/b", "../../javascript:x") },
    { out: "/evil.com", url: withLeadingSlash("\\evil.com") },
    { out: "/evil.com", url: withLeadingSlash("\t/evil.com") },
    { out: "/evil.com", url: withoutProtocol("file:////evil.com") },
  ])("$url", ({ out, url }) => {
    expect(url).toBe(out);
    expect(new URL(url, "https://self.test").host).toBe("self.test");
  });
});

describe("only the characters that a browser skips are skipped", () => {
  it("a no-break space is part of a path", () => {
    expect(parseURL("\u00A0//evil.com").host).toStrictEqual(Option.none());
    expect(new URL("\u00A0//evil.com", "https://self.test").host).toBe("self.test");
  });

  it.each(["http://evil.com ", "http://evil.com\u0001", "http://evil.com\n \u001F"])(
    "%j has the host evil.com",
    (input) => {
      expect(parseURL(input).host).toStrictEqual(Option.some("evil.com"));
      expect(new URL(input).host).toBe("evil.com");
    }
  );
});

describe("a normalised host stays the same when it is normalised again", () => {
  it.each(["http://\u210C.com/", "http://evil\uFF052ecom/", "http://\u0130.com/"])(
    "%j",
    (input) => {
      const once = normalizeURL(input);

      expect(normalizeURL(once)).toBe(once);
      expect(once).toBe(once.replace(/^http:\/\/[^/%]*/u, (host) => host.toLowerCase()));
    }
  );
});
