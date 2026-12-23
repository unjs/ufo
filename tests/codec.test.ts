import { describe, expect, it } from "@effect/vitest";
import { Effect, Option, Result, Schema } from "effect";

import { ParsedURLFromString, parseURL, toURL } from "../src";

const decode = Schema.decodeEffect(ParsedURLFromString);
const encode = Schema.encodeEffect(ParsedURLFromString);

describe("parsedURLFromString", () => {
  it.effect("round-trips a normalized URL string", () =>
    Effect.gen(function* () {
      const parsed = yield* decode("HTTP://Example.COM/a?b=1#h");

      const encoded = yield* encode(parsed);
      const decodedAgain = yield* decode(encoded);

      expect(parsed).toStrictEqual({
        auth: Option.none(),
        hash: "#h",
        host: Option.some("Example.COM"),
        pathname: "/a",
        protocol: Option.some("http:"),
        search: "?b=1",
      });

      expect(encoded).toBe("http://Example.COM/a?b=1#h");
      expect(decodedAgain).toStrictEqual(parsed);
    })
  );

  it.effect("keeps protocol-relative and relative spellings", () =>
    Effect.gen(function* () {
      const written = yield* Effect.forEach(
        ["//x.io/a", "///a", "/x?b=1#h"],
        (input) => decode(input).pipe(Effect.flatMap(encode)),
        { concurrency: 1 }
      );

      expect(written).toStrictEqual(["//x.io/a", "//a", "/x?b=1#h"]);
    })
  );
});

describe("toURL", () => {
  it("converts text, a parsed URL, and a relative URL with a base", () => {
    const expected = Result.succeed(new URL("https://api.com/users?page=1"));

    expect(toURL("https://api.com/users?page=1")).toStrictEqual(expected);
    expect(toURL(parseURL("https://api.com/users?page=1"))).toStrictEqual(expected);
    expect(toURL("/users?page=1", "https://api.com")).toStrictEqual(expected);
  });

  it("fails when a relative URL has no base", () => {
    expect(Result.isFailure(toURL("/users"))).toBe(true);
  });
});
