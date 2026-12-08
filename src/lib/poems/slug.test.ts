import { describe, expect, it } from "vitest";

import { slugify } from "./slug.ts";

describe("slugify", () => {
  it("lowercases and hyphenates, dropping punctuation", () => {
    expect(slugify("Kitchen, 6 a.m.")).toBe("kitchen-6-a-m");
  });

  it("handles all-caps titles", () => {
    expect(slugify("LIKE A BEAR")).toBe("like-a-bear");
  });

  it("strips accents and collapses repeated separators", () => {
    expect(slugify("Café  Noir!")).toBe("cafe-noir");
  });
});
