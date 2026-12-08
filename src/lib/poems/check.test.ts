import { mkdirSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { checkNotes, formatReport } from "./check.ts";
import { importNote } from "./importer.ts";
import { writePoemDir } from "./test-helpers.ts";

/** A source folder and a poems folder with "Slack Tide" (published) and "Undertow" (draft) imported. */
function setup() {
  const src = writePoemDir({
    "Slack Tide.md": "Slack Tide\n\nold line\nkept line\n",
    "Undertow.md": "draft placeholder\n",
  });
  const poems = writePoemDir({});
  importNote(src, poems, "Slack Tide.md");
  importNote(src, poems, "Undertow.md");
  // Publish Slack Tide, as a person would after filling in its label.
  writeFileSync(
    join(poems, "slack-tide.md"),
    '---\ntitle: "Slack Tide"\npublished: true\nspecimen: 22\ntheme: "water"\nhabitat: "tidal"\nsource: "Slack Tide.md"\n---\nold line\nkept line\n',
  );
  return { src, poems };
}

describe("checkNotes", () => {
  it("reports nothing when notes match their snapshots", () => {
    const { src, poems } = setup();
    expect(checkNotes(src, poems)).toEqual({ edited: [], new: [], missing: [] });
    expect(formatReport(checkNotes(src, poems))).toBe(
      "Nothing has changed in Obsidian since the last import.",
    );
  });

  it("reports an edited note with a diff", () => {
    const { src, poems } = setup();
    writeFileSync(join(src, "Slack Tide.md"), "Slack Tide\n\nold line changed\nkept line\n");
    const [e] = checkNotes(src, poems).edited;
    expect(e).toMatchObject({ slug: "slack-tide", source: "Slack Tide.md", published: true });
    expect(e.diff).toContain("-old line");
    expect(e.diff).toContain("+old line changed");
  });

  it("checks drafts too", () => {
    const { src, poems } = setup();
    writeFileSync(join(src, "Undertow.md"), "draft placeholder, edited\n");
    expect(checkNotes(src, poems).edited).toMatchObject([
      { slug: "undertow", published: false },
    ]);
  });

  it("reports new notes and ignores junk", () => {
    const { src, poems } = setup();
    writeFileSync(join(src, "Fresh.md"), "fresh placeholder\n");
    writeFileSync(join(src, ".DS_Store"), "junk");
    writeFileSync(join(src, "x.txt"), "junk");
    mkdirSync(join(src, "sub"));
    writeFileSync(join(src, "sub/Inner.md"), "nested placeholder\n");
    expect(checkNotes(src, poems)).toEqual({ edited: [], new: ["Fresh.md"], missing: [] });
  });

  it("reports a rename as one missing and one new", () => {
    const { src, poems } = setup();
    renameSync(join(src, "Slack Tide.md"), join(src, "Slack Water.md"));
    expect(checkNotes(src, poems)).toMatchObject({
      edited: [],
      new: ["Slack Water.md"],
      missing: [{ slug: "slack-tide", source: "Slack Tide.md" }],
    });
  });

  it("never writes to either folder", () => {
    const { src, poems } = setup();
    writeFileSync(join(src, "Slack Tide.md"), "changed\n");
    const stamp = (dir: string) =>
      readdirSync(dir, { recursive: true })
        .map((f) => `${f}:${statSync(join(dir, String(f))).mtimeMs}`)
        .sort();
    const before = [stamp(src), stamp(poems)];
    checkNotes(src, poems);
    expect([stamp(src), stamp(poems)]).toEqual(before);
  });
});

describe("formatReport", () => {
  it("formats each section with a heading and marks drafts", () => {
    const { src, poems } = setup();
    writeFileSync(join(src, "Undertow.md"), "draft placeholder, edited\n");
    writeFileSync(join(src, "Fresh.md"), "fresh placeholder\n");
    renameSync(join(src, "Slack Tide.md"), join(src, "Slack Water.md"));
    const text = formatReport(checkNotes(src, poems));
    expect(text).toContain("Edited (1)");
    expect(text).toContain("undertow (draft)");
    expect(text).toContain("+draft placeholder, edited");
    expect(text).toContain("New (2)");
    expect(text).toContain("Fresh.md");
    expect(text).toContain("Missing (1)");
    expect(text).toContain("slack-tide");
  });
});
