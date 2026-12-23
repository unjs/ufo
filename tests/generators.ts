import { Schema } from "effect";

/** Text shaped like a URL, so generated input reaches the scheme, host, query and fragment code. */
export const UrlText = Schema.TemplateLiteral([
  Schema.Literals([
    "",
    "/",
    "//",
    "http://",
    "HTTPS://",
    "file:///",
    "mailto:",
    "http://u:p@",
    "\\",
  ]),
  Schema.String,
  Schema.Literals(["", ":80", "/", "//", "/a/../b"]),
  Schema.String,
  Schema.Literals(["", "?", "?a=1&b=2", "?&a"]),
  Schema.String,
  Schema.Literals(["", "#", "#h?x"]),
  Schema.String,
]);
