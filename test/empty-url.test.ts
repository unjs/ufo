import { describe, expect, it } from "vitest";
import { isEmptyURL, isNonEmptyURL } from "../src";

describe("isEmptyURL", () => {
  it("returns true for empty string", () => {
    expect(isEmptyURL("")).toBe(true);
  });

  it("returns true for null/undefined", () => {
    expect(isEmptyURL(null as unknown as string)).toBe(true);
    expect(isEmptyURL(undefined as unknown as string)).toBe(true);
  });

  it("returns true for '/'", () => {
    expect(isEmptyURL("/")).toBe(true);
  });

  it("returns true for '?'", () => {
    expect(isEmptyURL("?")).toBe(true);
  });

  it("returns true for '#'", () => {
    expect(isEmptyURL("#")).toBe(true);
  });

  it("returns false for paths with content", () => {
    expect(isEmptyURL("/foo")).toBe(false);
    expect(isEmptyURL("/foo/bar")).toBe(false);
  });

  it("returns false for URLs with query", () => {
    expect(isEmptyURL("/foo?a=1")).toBe(false);
    expect(isEmptyURL("?a=1")).toBe(false);
  });

  it("returns false for URLs with fragment", () => {
    expect(isEmptyURL("/foo#top")).toBe(false);
    expect(isEmptyURL("#top")).toBe(false);
  });

  it("returns false for protocol-relative URLs", () => {
    expect(isEmptyURL("//example.com")).toBe(false);
  });

  it("returns false for full URLs", () => {
    expect(isEmptyURL("https://example.com")).toBe(false);
  });
});

describe("isNonEmptyURL", () => {
  it("returns false for empty string", () => {
    expect(isNonEmptyURL("")).toBe(false);
  });

  it("returns false for null/undefined", () => {
    expect(isNonEmptyURL(null as unknown as string)).toBe(false);
    expect(isNonEmptyURL(undefined as unknown as string)).toBe(false);
  });

  it("returns false for '/'", () => {
    expect(isNonEmptyURL("/")).toBe(false);
  });

  it("returns false for '?'", () => {
    expect(isNonEmptyURL("?")).toBe(false);
  });

  it("returns false for '#'", () => {
    expect(isNonEmptyURL("#")).toBe(false);
  });

  it("returns true for paths with content", () => {
    expect(isNonEmptyURL("/foo")).toBe(true);
    expect(isNonEmptyURL("/foo/bar")).toBe(true);
  });

  it("returns true for URLs with query", () => {
    expect(isNonEmptyURL("/foo?a=1")).toBe(true);
    expect(isNonEmptyURL("?a=1")).toBe(true);
  });

  it("returns true for URLs with fragment", () => {
    expect(isNonEmptyURL("/foo#top")).toBe(true);
    expect(isNonEmptyURL("#top")).toBe(true);
  });

  it("returns true for protocol-relative URLs", () => {
    expect(isNonEmptyURL("//example.com")).toBe(true);
  });

  it("returns true for full URLs", () => {
    expect(isNonEmptyURL("https://example.com")).toBe(true);
  });
});
