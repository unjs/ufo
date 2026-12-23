import { describe, expect, it } from "@effect/vitest";
import { Option } from "effect";

import { normalizeURL, parseURL, withoutTrailingSlash } from "../src";

describe("normalizeURL", () => {
  const tests = [
    { input: "", out: "" },
    { input: "\u0000http://google.com", out: "http://google.com" },
    { input: ".", out: "." },
    { input: ".#hash", out: ".#hash" },
    { input: "./", out: "./" },
    { input: "./?foo=123#hash", out: "./?foo=123#hash" },
    { input: "./foo", out: "./foo" },
    { input: ".?foo=123", out: ".?foo=123" },
    { input: "/%", out: "/%25" },
    { input: "/%c", out: "/%25c" },
    { input: "/bar", out: "/bar" },
    { input: "/http:/", out: "/http:/" },
    { input: "/test%2Bfile.txt", out: "/test%2Bfile.txt" },
    { input: "/test?query=123#hash", out: "/test?query=123#hash" },
    { input: "/test?query=123,123#hash, test", out: "/test?query=123%2C123#hash,%20test" },
    { input: "bar", out: "bar" },
    {
      input: "http://[2001:db8:85a3:8d3:1319:8a2e:370:7348]/",
      out: "http://[2001:db8:85a3:8d3:1319:8a2e:370:7348]/",
    },
    { input: "http://example.com/foo\\bar", out: "http://example.com/foo/bar" },
    { input: "http://foo.com", out: "http://foo.com" },
    { input: "http://foo.com/bar", out: "http://foo.com/bar" },
    { input: "http://foo.com/test?query=123#hash", out: "http://foo.com/test?query=123#hash" },
    {
      input: "http://localhost/?email=some%2Bv1%40email.com",
      out: "http://localhost/?email=some%2Bv1%40email.com",
    },
    {
      input: "http://localhost/?email=some+v1@email.com",
      out: "http://localhost/?email=some+v1%40email.com",
    },
    {
      input: "http://localhost/?redirect=http:%2F%2Fgoogle.com?q=test",
      out: "http://localhost/?redirect=http%3A%2F%2Fgoogle.com%3Fq%3Dtest",
    },
    {
      input: "http://localhost/abc/deg%2F%2Ftest?email=some+v1@email.com",
      out: "http://localhost/abc/deg%2F%2Ftest?email=some+v1%40email.com",
    },
    {
      input: "http://localhost/abc/deg%2f%3f%26?email=some+v1@email.com&foo=bar",
      out: "http://localhost/abc/deg%2F%3F%26?email=some+v1%40email.com&foo=bar",
    },
    { input: "http://localhost:3000", out: "http://localhost:3000" },
    {
      input: "http://my_email%40gmail.com:password@www.my_site.com",
      out: "http://my_email%40gmail.com:password@www.my_site.com",
    },
    {
      input: "http://test.com/%C3%B6?foo=تست",
      out: "http://test.com/%C3%B6?foo=%D8%AA%D8%B3%D8%AA",
    },
    { input: "proto://path/to", out: "proto://path/to" },
    { input: "test?query=123#hash", out: "test?query=123#hash" },
  ];

  const validURLS = [
    "http://foo.com/blah_blah",
    "http://foo.com/blah_blah/",
    "http://foo.com/blah_blah_(wikipedia)",
    "http://foo.com/blah_blah_(wikipedia)_(again)",
    "http://www.example.com/wpstyle/?p=364",
    "https://www.example.com/foo/?bar=baz&inga=42&quux=",
    "http://✪df.ws/123",
    "http://userid:password@example.com:8080",
    "http://userid:password@example.com:8080/",
    "http://userid@example.com",
    "http://userid@example.com/",
    "http://userid@example.com:8080",
    "http://userid@example.com:8080/",
    "http://userid:password@example.com",
    "http://userid:password@example.com/",
    "http://142.42.1.1/",
    "http://142.42.1.1:8080/",
    "http://➡.ws/䨹",
    "http://⌘.ws",
    "http://⌘.ws/",
    "http://foo.com/blah_(wikipedia)#cite-1",
    "http://foo.com/blah_(wikipedia)_blah#cite-1",
    "http://foo.com/unicode_(✪)_in_parens",
    "http://foo.com/(something)?after=parens",
    "http://☺.damowmow.com/",
    "http://code.google.com/events/#&product=browser",
    "http://j.mp",
    "ftp://foo.bar/baz",
    // 'http://foo.bar/?q=Tes +URL-encoded stuff#FOO bAR+BAZ',
    "http://مثال.إختبار",
    "http://例子.测试",
    "http://उदाहरण.परीक्षा",
    // 'http://-.~_!$&\'() * +,;=:% 40: 80 % 2f:::::: @example.com',
    "http://1337.net",
    "http://a.b-c.de",
    "http://223.255.255.254",
  ];

  it.each(tests)("$input", (t) => {
    expect(normalizeURL(t.input)).toBe(t.out);
  });

  it.each(validURLS)("%s", (input) => {
    expect(withoutTrailingSlash(normalizeURL(input))).toBe(
      withoutTrailingSlash(new URL(input).href)
    );
  });
});

describe("normalizeURL host round-trip (no authority leak)", () => {
  // Percent-encoded structural characters in the host slot must not decode into
  // Raw `/?#@` during normalization — otherwise the browser reparses the
  // Authority at those chars and the host allowlist desyncs.
  const cases = [
    { input: "http://a%2Fb.com/", expectedHost: "a%2Fb.com" },
    { input: "http://user@a%2Fb.com/", expectedHost: "a%2Fb.com" },
    { input: "http://a%3Fb.com/", expectedHost: "a%3Fb.com" },
    { input: "http://a%23b.com/", expectedHost: "a%23b.com" },
    { input: "http://a%40b.com/", expectedHost: "a%40b.com" },
  ];

  it.each(cases)("$input host round-trips as $expectedHost", (t) => {
    const norm = normalizeURL(t.input);

    expect(parseURL(norm).host).toStrictEqual(Option.some(t.expectedHost));
  });
});
