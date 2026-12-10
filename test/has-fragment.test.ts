import { describe, expect, it } from "vitest";
import { hasFragment } from "../src";

describe("hasFragment", () => {
  it("returns true for URL with non-empty fragment", () => {
    expect(hasFragment("/foo#bar")).toBe(true);
    expect(hasFragment("/foo#top")).toBe(true);
    expect(hasFragment("/foo?a=1#section")).toBe(true);
    expect(hasFragment("https://example.com/page#anchor")).toBe(true);
  });

  it("returns false for URL with empty fragment", () => {
    expect(hasFragment("/foo#")).toBe(false);
  });

  it("returns false for URL without fragment", () => {
    expect(hasFragment("/foo")).toBe(false);
    expect(hasFragment("/foo?a=1")).toBe(false);
    expect(hasFragment("/foo/bar/baz")).toBe(false);
  });

  it("returns false for root path", () => {
    expect(hasFragment("/")).toBe(false);
  });

  it("returns false for empty/undefined input", () => {
    expect(hasFragment("")).toBe(false);
    expect(hasFragment(null as unknown as string)).toBe(false);
    expect(hasFragment(undefined as unknown as string)).toBe(false);
  });

  it("returns false for protocol-relative URLs without fragment", () => {
    expect(hasFragment("//example.com")).toBe(false);
  });

  it("handles encoded fragments", () => {
    expect(hasFragment("/foo#%20section")).toBe(true);
  });
});
