// The first 100 web URLs of the WHATWG test suite. `EXPECTED_FAILURES` lists the ones where
// `parseURL` keeps the text as written and a browser rewrites it. The list may only shrink.
import { describe, expect, it } from "@effect/vitest";
import { Array, pipe } from "effect";

import { parseURL } from "../src";
import { expectedOf, urlCases } from "./fixtures";

const SPECIAL_PREFIXES = ["http:", "https:", "ws:", "wss:", "ftp:", "file:"];

const specialCases = pipe(
  urlCases,
  Array.filter((c) => SPECIAL_PREFIXES.some((prefix) => c.input.toLowerCase().startsWith(prefix)))
);

const CASE_COUNT = 100;
const subset = Array.take(specialCases, CASE_COUNT);

const EXPECTED_FAILURES: ReadonlySet<string> = new Set([
  // An empty path, which a browser writes as `/`
  "http://example\t.\norg",
  // Empty-password stripping — WPT strips trailing ":" from auth
  "https://test:@test",
  // Empty credentials — WPT strips ":@"
  "https://:@test",
  // Single-slash relative-style — WPT resolves against base; better-ufo treats as opaque
  "http://f:21/ b ? d # e ",
  "http://f:/c",
  "http://f:\n/c",
  "http://f:00000000000000/c",
  "http://f:00000000000000000000080/c",
  "http::@c:29",
  "http://::@c@d:2",
  // IPv6 address normalization
  "http:[61:27]/:foo",
  "http://[2001::1]",
  "http://[::127.0.0.1]",
  "http://[0:0:0:0:0:0:13.1.68.3]",
  "http://[2001::1]:80",
  // Single-slash scheme-specific
  "http:/example.com/",
  "file:/example.com/",
  "ftp:/example.com/",
  "https:/example.com/",
  "ws:/example.com/",
  "wss:/example.com/",
  // Scheme-relative (no slashes) — WPT resolves against base
  "http:foo.com",
  "http:example.com/",
  "ftp:example.com/",
  "https:example.com/",
  "ws:example.com/",
  "wss:example.com/",
  // File: scheme specifics
  String.raw`file:c:\foo\bar.html`,
  "file://test",
  "file://localhost",
  "file://localhost/",
  "file://localhost/test",
  "file:test",
  // Dot-segment normalization — WPT resolves ./.. etc.; better-ufo does not
  "http://example.com/././foo",
  "http://example.com/./.foo",
  "http://example.com/foo/.",
  "http://example.com/foo/./",
  "http://example.com/foo/bar/..",
  "http://example.com/foo/bar/../",
  "http://example.com/foo/bar/../ton",
  "http://example.com/foo/bar/../ton/../../a",
  "http://example.com/foo/../../..",
  "http://example.com/foo/../../../ton",
  "http://example.com/foo/%2e",
  "http://example.com/foo/%2e./%2e%2e/.%2e/%2e.bar",
  "http://example.com////../..",
  "http://example.com/foo/bar//../..",
  "http://example.com/foo/bar//..",
  // Tab + U+0091 in path (exact bytes from WPT fixture)
  "http://example.com/foo\t\u0091%91",
  // Unicode path normalization
  "http://example.com/\u4F60\u597D\u4F60\u597D",
  "http://example.com/\u2025/foo",
  "http://example.com/\u202E/foo/\u202D/bar",
  // BOM in path
  "http://example.com/\uFEFF/foo",
  // Percent-encoding edge cases (U+00C2 U+00A9 = Latin-1 encoded ©)
  "http://example.com/foo%2\u00C2\u00A9zbar",
  // Hash normalization — WPT expects empty string for bare "#"
  "http://www.google.com/foo?bar=baz#",
  "http://www.google.com/foo?bar=baz# \u00BB",
  // Missing path — WPT adds trailing "/"
  "http://www.google.com",
  // Hex-encoded host
  "http://192.0x00A80001",
  // %2E in path — WPT resolves; better-ufo preserves
  "http://www/foo/%2E/html",
  // Default-port stripping — WPT strips default ports; better-ufo keeps them
  "http://foo:80/",
  "https://foo:443/",
  "ftp://foo:21/",
  "ws://foo:80/",
]);

const failing = Array.filter(subset, (c) => EXPECTED_FAILURES.has(c.input));
const passing = Array.filter(subset, (c) => !EXPECTED_FAILURES.has(c.input));

describe("the WPT urltestdata.json (special-scheme subset)", () => {
  it.each(passing)("$input", (c) => {
    expect(parseURL(c.input)).toMatchObject(expectedOf(c));
  });

  it.fails.each(failing)("$input", (c) => {
    expect(parseURL(c.input)).toMatchObject(expectedOf(c));
  });
});
