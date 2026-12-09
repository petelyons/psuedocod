import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { poemFile, writePoemDir } from "@/lib/poems/test-helpers";

import CataloguePage, { metadata } from "./page";

const published = (title: string, specimen: number, theme: string, habitat: string) =>
  poemFile({ title, published: true, specimen, theme, habitat, source: `${title}.md` });

const three = {
  "standup.md": published("Standup", 14, "work", "fluorescent"),
  "slack-tide.md": published("Slack Tide", 22, "water", "tidal"),
  "kitchen.md": published("Kitchen", 31, "love", "shared"),
  "draft-poem.md": poemFile({ title: "Draft Poem", published: false }),
};

afterEach(() => {
  delete process.env.POEMS_DIR;
});

describe("CataloguePage", () => {
  it("lists published poems, lowest specimen first, each linking to its page", () => {
    process.env.POEMS_DIR = writePoemDir(three);
    render(<CataloguePage />);
    const links = screen.getAllByRole("link", { name: /^\d{3}/ });
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/catalogue/standup",
      "/catalogue/slack-tide",
      "/catalogue/kitchen",
    ]);
    expect(links[1]).toHaveAccessibleName(/^022\b.*Slack Tide.*tidal/);
    expect(screen.queryByText("Draft Poem")).toBeNull();
    expect(screen.getByText("Catalogue · 3 specimens")).toBeInTheDocument();
    expect(screen.getByText("© Pete Lyons · All rights reserved")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /psuedocod/ })).toHaveAttribute("href", "/");
  });

  it("never names a theme", () => {
    process.env.POEMS_DIR = writePoemDir(three);
    render(<CataloguePage />);
    expect(
      screen.queryByText(/\b(water|nature|life|work|stress|love|wife)\b/i),
    ).toBeNull();
  });

  it("renders an empty register without crashing", () => {
    process.env.POEMS_DIR = writePoemDir({});
    render(<CataloguePage />);
    expect(screen.getByText("Catalogue · 0 specimens")).toBeInTheDocument();
    expect(screen.queryAllByRole("link", { name: /^\d{3}/ })).toHaveLength(0);
  });

  it("uses the singular for one poem", () => {
    process.env.POEMS_DIR = writePoemDir({ "standup.md": three["standup.md"] });
    render(<CataloguePage />);
    expect(screen.getByText("Catalogue · 1 specimen")).toBeInTheDocument();
  });

  it("titles the page", () => {
    expect(metadata.title).toBe("Catalogue · psuedocod");
  });
  it("links to the about page from its footer", () => {
    process.env.POEMS_DIR = writePoemDir(three);
    render(<CataloguePage />);
    expect(
      within(screen.getByRole("contentinfo")).getByRole("link", { name: "About" }),
    ).toHaveAttribute("href", "/about");
  });
});
