import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { parseFrontmatter } from "./frontmatter.ts";
import { acceptNote, importAll, importNote, knownSources, listNotes } from "./importer.ts";
import { poemFile, writePoemDir } from "./test-helpers.ts";

function sourceDir() {
  const src = writePoemDir({
    "Slack Tide.md": "Slack Tide\n\nplaceholder line  \nanother\n",
    "Fresh.md": "fresh placeholder\n",
    ".DS_Store": "junk",
    "notes.txt": "not a note",
    "Sub/Inner.md": "in a subfolder\n",
  });
  return src;
}

/** Every file under dir, with its bytes and mtime, for before/after comparison. */
function fingerprint(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => {
      const file = join(e.parentPath, e.name);
      return `${file}:${statSync(file).mtimeMs}:${readFileSync(file).toString("base64")}`;
    })
    .sort();
}

describe("importNote", () => {
  it("imports a note as a verbatim snapshot plus an unpublished draft", () => {
    const src = sourceDir();
    const poems = writePoemDir({});
    const { slug, flags } = importNote(src, poems, "Slack Tide.md");

    expect(slug).toBe("slack-tide");
    expect(flags).toEqual([]);
    expect(readFileSync(join(poems, ".source/slack-tide.md"))).toEqual(
      readFileSync(join(src, "Slack Tide.md")),
    );
    const draft = parseFrontmatter(readFileSync(join(poems, "slack-tide.md"), "utf8"));
    expect(draft.data).toEqual({
      title: "Slack Tide",
      published: "false",
      specimen: "",
      theme: "",
      habitat: "",
      source: "Slack Tide.md",
    });
    expect(draft.body).toBe("placeholder line\nanother\n");
  });

  it("refuses to overwrite an existing poem", () => {
    const src = sourceDir();
    const poems = writePoemDir({});
    importNote(src, poems, "Slack Tide.md");
    expect(() => importNote(src, poems, "Slack Tide.md")).toThrow(/already exists/);
  });
});

describe("listNotes and knownSources", () => {
  it("lists only .md files directly in the folder", () => {
    expect(listNotes(sourceDir())).toEqual(["Fresh.md", "Slack Tide.md"]);
  });

  it("names the file when a poem's label cannot be read", () => {
    const poems = writePoemDir({ "bad.md": '---\ntitle: "She said "hi""\n---\nx\n' });
    expect(() => knownSources(poems)).toThrow(/bad\.md.*title/);
  });

  it("maps every repo poem's source to its slug, published or not", () => {
    const poems = writePoemDir({
      "a.md": poemFile({ title: "A", published: true, source: "A note.md" }),
      "b.md": poemFile({ title: "B", published: false, source: "B note.md" }),
      ".source/a.md": "snapshot",
    });
    expect(knownSources(poems)).toEqual(
      new Map([
        ["A note.md", "a"],
        ["B note.md", "b"],
      ]),
    );
  });
});

describe("importAll", () => {
  it("imports every note not already in the repo, skipping junk", () => {
    const src = sourceDir();
    const poems = writePoemDir({});
    importNote(src, poems, "Slack Tide.md");
    expect(importAll(src, poems).map((r) => r.filename)).toEqual(["Fresh.md"]);
    expect(readdirSync(poems).sort()).toEqual([".source", "fresh.md", "slack-tide.md"]);
  });
});

describe("the about note", () => {
  it("is left out of listNotes", () => {
    const src = writePoemDir({ "A.md": "a\n", "About the site.md": "about\n" });
    expect(listNotes(src)).toEqual(["A.md"]);
  });

  it("keeps its slug: a note titled About is refused, not imported", () => {
    const src = writePoemDir({ "About.md": "a renamed about note\n" });
    const poems = writePoemDir({});
    expect(() => importNote(src, poems, "About.md")).toThrow(/reserved/);
    expect(importAll(src, poems)).toMatchObject([{ filename: "About.md", error: expect.stringMatching(/reserved/) }]);
    expect(readdirSync(poems)).toEqual([]);
  });

  it("is not imported by importAll", () => {
    const src = writePoemDir({ "A.md": "a\n", "About the site.md": "about\n" });
    const poems = writePoemDir({});
    importAll(src, poems);
    expect(readdirSync(poems)).not.toContain("about-the-site.md");
  });
});

describe("importAll with clashing slugs", () => {
  it("imports what it can and reports each clash instead of stopping", () => {
    const src = writePoemDir({
      // Different files, same slug. (Not a case-only clash: macOS disks are case-insensitive.)
      "Birthday 2011.md": "placeholder one\n",
      "Birthday-2011.md": "placeholder two\n",
      "Zed.md": "placeholder three\n",
    });
    const poems = writePoemDir({});
    expect(importAll(src, poems)).toEqual([
      { filename: "Birthday 2011.md", slug: "birthday-2011", flags: [] },
      { filename: "Birthday-2011.md", error: expect.stringMatching(/"birthday-2011" already exists/) },
      { filename: "Zed.md", slug: "zed", flags: [] },
    ]);
  });
});

describe("acceptNote", () => {
  it("refreshes the snapshot from the current note", () => {
    const src = sourceDir();
    const poems = writePoemDir({});
    importNote(src, poems, "Slack Tide.md");
    writeFileSync(join(src, "Slack Tide.md"), "Slack Tide\n\nedited placeholder\n");
    acceptNote(src, poems, "slack-tide");
    expect(readFileSync(join(poems, ".source/slack-tide.md"), "utf8")).toBe(
      "Slack Tide\n\nedited placeholder\n",
    );
  });

  it("fails clearly for an unknown slug or a missing source note", () => {
    const src = sourceDir();
    const poems = writePoemDir({
      "gone.md": poemFile({ title: "Gone", published: false, source: "Gone.md" }),
    });
    expect(() => acceptNote(src, poems, "nope")).toThrow(/no poem "nope"/);
    expect(() => acceptNote(src, poems, "gone")).toThrow(/source note missing: Gone\.md/);
  });
});

describe("the source folder", () => {
  it("is never written to", () => {
    const src = sourceDir();
    mkdirSync(join(src, "Empty"), { recursive: true });
    const poems = writePoemDir({});
    const before = fingerprint(src);
    const beforeEntries = readdirSync(src).sort();

    importAll(src, poems);
    acceptNote(src, poems, "slack-tide");

    expect(fingerprint(src)).toEqual(before);
    expect(readdirSync(src).sort()).toEqual(beforeEntries);
  });
});
