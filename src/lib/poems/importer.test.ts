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
