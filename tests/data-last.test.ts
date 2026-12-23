import { describe, expect, it } from "@effect/vitest";
import { Result, pipe } from "effect";

import {
  filterQuery,
  withBase,
  withFragment,
  withHost,
  withPort,
  withProtocol,
  withQuery,
  withoutBase,
} from "../src";

const keep = (key: string) => key !== "b";

describe("data-last forms", () => {
  it("withBase", () => {
    expect(withBase("/foo", "/api")).toBe("/api/foo");
    expect(pipe("/foo", withBase("/api"))).toBe("/api/foo");
    expect(pipe("//host/x", withBase("/", { allowProtocolRelative: true }))).toBe("//host/x");
  });

  it("withoutBase", () => {
    expect(withoutBase("/api/foo", "/api")).toBe("/foo");
    expect(pipe("/api/foo", withoutBase("/api"))).toBe("/foo");
  });

  it("withQuery", () => {
    expect(withQuery("/foo", { a: "1" })).toBe("/foo?a=1");
    expect(pipe("/foo", withQuery({ a: "1" }))).toBe("/foo?a=1");
  });

  it("filterQuery", () => {
    const input = "/x?a=1&b=2";

    expect(filterQuery(input, keep)).toBe("/x?a=1");
    expect(pipe(input, filterQuery(keep))).toBe("/x?a=1");
  });

  it("withFragment", () => {
    expect(withFragment("/foo", "bar")).toBe("/foo#bar");
    expect(pipe("/foo", withFragment("bar"))).toBe("/foo#bar");
  });

  it("withHost", () => {
    expect(withHost("http://a.com/x", "b.com")).toBe("http://b.com/x");
    expect(pipe("http://a.com/x", withHost("b.com"))).toBe("http://b.com/x");
  });

  it("withPort", () => {
    expect(withPort("http://a.com/x", 8080)).toStrictEqual(Result.succeed("http://a.com:8080/x"));
    expect(pipe("http://a.com/x", withPort(8080))).toStrictEqual(
      Result.succeed("http://a.com:8080/x")
    );
  });

  it("withProtocol", () => {
    expect(withProtocol("http://a.com", "https://")).toBe("https://a.com");
    expect(pipe("http://a.com", withProtocol("https://"))).toBe("https://a.com");
  });
});
