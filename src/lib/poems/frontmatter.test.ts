import { describe, expect, it } from "vitest";

import { parseFrontmatter, serializeFrontmatter } from "./frontmatter.ts";

describe("parseFrontmatter", () => {
  it("parses quoted and bare values and returns the body", () => {
    const { data, body } = parseFrontmatter(
      '---\ntitle: "Slack Tide: Ebb"\npublished: true\nspecimen: 22\n---\nline one\n',
    );
    expect(data).toEqual({
      title: "Slack Tide: Ebb",
      published: "true",
      specimen: "22",
    });
    expect(body).toBe("line one\n");
  });

  it("treats a file without frontmatter as all body", () => {
    expect(parseFrontmatter("just a line\n")).toEqual({
      data: {},
      body: "just a line\n",
    });
  });

  it("allows an empty value", () => {
    expect(parseFrontmatter("---\nhabitat:\n---\nx\n").data).toEqual({
      habitat: "",
    });
  });

  it("round-trips through serialize", () => {
    const text = serializeFrontmatter(
      { title: 'He said "no": twice', published: false, specimen: 3 },
      "a\n",
    );
    expect(parseFrontmatter(text)).toEqual({
      data: { title: 'He said "no": twice', published: "false", specimen: "3" },
      body: "a\n",
    });
  });
});
