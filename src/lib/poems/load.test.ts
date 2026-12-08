import { describe, expect, it } from "vitest";

import { formatSpecimen, specimenCount } from "./format";
import { getNeighbours, getPoem, loadPoems } from "./load";
import { poemFile, writePoemDir } from "./test-helpers";

const published = (
  title: string,
  specimen: number,
  theme: string,
  habitat: string,
) =>
  poemFile(
    { title, published: true, specimen, theme, habitat, source: `${title}.md` },
    "placeholder line\n",
  );

const validFiles = {
  "standup.md": published("Standup", 14, "work", "fluorescent"),
  "slack-tide.md": published("Slack Tide", 22, "water", "tidal"),
  "kitchen.md": published("Kitchen", 31, "love", "shared"),
  "draft-poem.md": poemFile(
    { title: "Draft Poem", published: false, theme: "", habitat: "" },
    "unfinished placeholder\n",
  ),
};

describe("loadPoems", () => {
  const dir = writePoemDir(validFiles);

  it("returns only published poems, highest specimen first, slug from filename", () => {
    expect(loadPoems(dir).map((p) => [p.slug, p.specimen])).toEqual([
      ["kitchen", 31],
      ["slack-tide", 22],
      ["standup", 14],
    ]);
  });

  it("returns the label fields and body", () => {
    const tide = loadPoems(dir).find((p) => p.slug === "slack-tide");
    expect(tide).toEqual({
      slug: "slack-tide",
      title: "Slack Tide",
      specimen: 22,
      theme: "water",
      habitat: "tidal",
      source: "Slack Tide.md",
      body: "placeholder line\n",
    });
  });

  it("keeps an inscription when present", () => {
    const d = writePoemDir({
      "a.md": poemFile(
        {
          title: "A",
          published: true,
          specimen: 2,
          theme: "water",
          habitat: "tidal",
          source: "A.md",
          inscription: "Placeholder Day 2020",
        },
        "x\n",
      ),
    });
    expect(loadPoems(d)[0].inscription).toBe("Placeholder Day 2020");
  });

  it("ignores drafts with incomplete fields", () => {
    expect(() => loadPoems(dir)).not.toThrow();
  });

  it("ignores the .source folder and non-.md files", () => {
    const d = writePoemDir({
      ...validFiles,
      ".source/slack-tide.md": "verbatim placeholder\n",
      "notes.txt": "not a poem",
    });
    expect(loadPoems(d).map((p) => p.slug)).toEqual([
      "kitchen",
      "slack-tide",
      "standup",
    ]);
  });

  it("returns [] for an empty dir", () => {
    expect(loadPoems(writePoemDir({}))).toEqual([]);
  });

  it("rejects a duplicate specimen, naming both files", () => {
    const dup = writePoemDir({
      "a.md": published("A", 14, "work", "fluorescent"),
      "b.md": published("B", 14, "work", "fluorescent"),
    });
    expect(() => loadPoems(dup)).toThrow(/duplicate specimen 14.*a\.md.*b\.md/);
  });

  it("rejects a missing field on a published poem", () => {
    const d = writePoemDir({
      "missing-habitat.md": poemFile(
        { title: "M", published: true, specimen: 5, theme: "work", source: "M.md" },
        "x\n",
      ),
    });
    expect(() => loadPoems(d)).toThrow(/missing-habitat\.md.*habitat/);
  });

  it("names the file when a label value is badly quoted", () => {
    const d = writePoemDir({ "bad.md": '---\ntitle: "She said "hi""\npublished: false\n---\nx\n' });
    expect(() => loadPoems(d)).toThrow(/bad\.md.*title/);
  });

  it("rejects an unknown theme", () => {
    const d = writePoemDir({ "s.md": published("S", 5, "sea", "tidal") });
    expect(() => loadPoems(d)).toThrow(/theme "sea"/);
  });

  it("rejects a specimen that is not a whole number", () => {
    const d = writePoemDir({
      "s.md": poemFile(
        { title: "S", published: true, specimen: "seven", theme: "work", habitat: "h", source: "S.md" },
        "x\n",
      ),
    });
    expect(() => loadPoems(d)).toThrow(/s\.md.*specimen/);
  });

  it("rejects specimen 1, which is the fish", () => {
    const d = writePoemDir({ "f.md": published("F", 1, "work", "fluorescent") });
    expect(() => loadPoems(d)).toThrow(/specimen must be 2 or higher/);
  });
});

describe("getPoem and getNeighbours", () => {
  const dir = writePoemDir(validFiles);

  it("finds published poems by slug and never drafts", () => {
    expect(getPoem("slack-tide", dir)?.title).toBe("Slack Tide");
    expect(getPoem("draft-poem", dir)).toBeUndefined();
    expect(getPoem("made-up", dir)).toBeUndefined();
  });

  it("finds neighbours by specimen number", () => {
    const n = getNeighbours("slack-tide", dir);
    expect([n.previous?.specimen, n.next?.specimen]).toEqual([14, 31]);
    expect(getNeighbours("kitchen", dir).next).toBeUndefined();
    expect(getNeighbours("standup", dir).previous).toBeUndefined();
  });

  it("gives a lone poem no neighbours", () => {
    const one = writePoemDir({ "standup.md": validFiles["standup.md"] });
    expect(getNeighbours("standup", one)).toEqual({});
  });
});

describe("format", () => {
  it("zero-pads specimen numbers to three digits", () => {
    expect(formatSpecimen(2)).toBe("002");
    expect(formatSpecimen(22)).toBe("022");
  });

  it("counts specimens, singular for one", () => {
    expect([specimenCount(0), specimenCount(1), specimenCount(3)]).toEqual([
      "0 specimens",
      "1 specimen",
      "3 specimens",
    ]);
  });
});
