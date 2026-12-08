import { describe, expect, it } from "vitest";

import { hasOwnIndent, toStanzas } from "./stanzas.ts";

describe("toStanzas", () => {
  it("splits on blank lines and keeps each line", () => {
    expect(toStanzas("a\nb\n\nc\n")).toEqual([["a", "b"], ["c"]]);
  });

  it("keeps leading whitespace", () => {
    expect(toStanzas("  indented\nflush")).toEqual([["  indented", "flush"]]);
  });

  it("treats runs of blank or whitespace-only lines as one break", () => {
    expect(toStanzas("\n\na\n\n  \n\nb\n\n")).toEqual([["a"], ["b"]]);
  });

  it("returns no stanzas for an empty body", () => {
    expect(toStanzas("")).toEqual([]);
  });
});

describe("hasOwnIndent", () => {
  it("is true when any non-blank line starts with whitespace", () => {
    expect(hasOwnIndent("a\n  b")).toBe(true);
    expect(hasOwnIndent("a\n\tb")).toBe(true);
  });

  it("is false for flush lines and whitespace-only blank lines", () => {
    expect(hasOwnIndent("a\n   \nb")).toBe(false);
  });
});
