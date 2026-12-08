import { describe, expect, it } from "vitest";

import { cleanupNote, titleFromFilename } from "./cleanup.ts";

describe("cleanupNote", () => {
  it("removes the title when it is repeated as the first line", () => {
    expect(cleanupNote("Slack Tide\n\nline\n", "Slack Tide").body).toBe("line\n");
  });

  it("removes a bold repeated title", () => {
    expect(cleanupNote("**Slack Tide**\nline", "Slack Tide").body).toBe("line\n");
  });

  it("removes an all-caps repeated title after leading blank lines", () => {
    expect(cleanupNote("\n\nSLACK TIDE\nline", "Slack Tide").body).toBe("line\n");
  });

  it("keeps a first line that only starts with the title", () => {
    expect(cleanupNote("Slack Tide rising\nline", "Slack Tide").body).toBe(
      "Slack Tide rising\nline\n",
    );
  });

  it("collapses stanza breaks to one blank line", () => {
    expect(cleanupNote("a\n\n  \n\nb", "T").body).toBe("a\n\nb\n");
  });

  it("normalises line endings and trailing whitespace, keeping leading whitespace", () => {
    expect(cleanupNote("  a   \r\nb\t\r\n", "T").body).toBe("  a\nb\n");
  });

  it("flags emphasis markers without stripping them", () => {
    expect(cleanupNote("a *b*", "T")).toEqual({
      body: "a *b*\n",
      flags: ["uses bold or italic markers"],
    });
  });

  it("flags a single closing line as a possible inscription", () => {
    expect(cleanupNote("a\nb\n\nMerry Christmas 2018", "T").flags).toContain(
      'possible inscription: "Merry Christmas 2018"',
    );
  });

  it("does not call a one-line poem an inscription", () => {
    expect(cleanupNote("only line", "T").flags).toEqual([]);
  });

  it("flags Markdown backslash escapes without removing them", () => {
    expect(cleanupNote("sells for \\$400.", "T")).toEqual({
      body: "sells for \\$400.\n",
      flags: ["contains Markdown escapes (\\$)"],
    });
  });
});

describe("titleFromFilename", () => {
  it("title-cases an all-caps filename and flags it", () => {
    expect(titleFromFilename("OWNER OF THE NOW.md")).toEqual({
      title: "Owner of the Now",
      flags: ["title was all caps"],
    });
    expect(titleFromFilename("THE SEA OF POSITIVE VIBES.md").title).toBe(
      "The Sea of Positive Vibes",
    );
  });

  it("leaves a mixed-case filename alone", () => {
    expect(titleFromFilename("Opening day 2008.md")).toEqual({
      title: "Opening day 2008",
      flags: [],
    });
  });
});
