import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ABOUT_NOTE, acceptAbout, loadAbout } from "./about.ts";
import { writePoemDir } from "./test-helpers.ts";

const ABOUT_MD = '---\nsource: "About the site.md"\n---\nHello.\n';

describe("acceptAbout", () => {
  it("copies the note to .source/about.md byte for byte", () => {
    const src = writePoemDir({ [ABOUT_NOTE]: "\nHello.  \n\nAgain.  " });
    const dir = writePoemDir({ "about.md": ABOUT_MD });
    acceptAbout(src, dir);
    expect(readFileSync(join(dir, ".source/about.md"))).toEqual(
      readFileSync(join(src, ABOUT_NOTE)),
    );
  });

  it("refuses when about.md is missing, writing nothing", () => {
    const src = writePoemDir({ [ABOUT_NOTE]: "Hello.\n" });
    const dir = writePoemDir({});
    expect(() => acceptAbout(src, dir)).toThrow(/no about page/);
    expect(existsSync(join(dir, ".source"))).toBe(false);
  });

  it("refuses when the note is missing", () => {
    const src = writePoemDir({});
    const dir = writePoemDir({ "about.md": ABOUT_MD });
    expect(() => acceptAbout(src, dir)).toThrow("source note missing: About the site.md");
  });
});

describe("loadAbout", () => {
  it("splits the body into paragraphs", () => {
    const dir = writePoemDir({
      "about.md": '---\nsource: "About the site.md"\n---\n\nOne.  Two.\n\n\nThree.  \n\n',
    });
    expect(loadAbout(dir)).toEqual(["One.  Two.", "Three."]);
  });
});
