import { describe, expect, test } from "vitest";
import { parseURL, stringifyParsedURL } from "../src";

describe("parseURL edge cases", () => {
  test("only treats a script protocol at the start as special", () => {
    expect(parseURL("https://example.com/data:x").protocol).toBe("https:");
    expect(parseURL("app-data://example.com").protocol).toBe("app-data:");
  });

  test("uses defaultProto for input without a protocol", () => {
    expect(parseURL("example.com/path", "https://")).toMatchObject({
      protocol: "https:",
      host: "example.com",
      pathname: "/path",
    });
  });

  test("parses and stringifies a protocol-relative URL", () => {
    const parsed = parseURL("//example.com/path");
    expect(parsed).toMatchObject({
      protocol: "",
      host: "example.com",
      pathname: "/path",
    });
    expect(stringifyParsedURL(parsed)).toBe("//example.com/path");
  });
});
