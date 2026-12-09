import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { poemFile, writePoemDir } from "@/lib/poems/test-helpers";

import AboutPage, { metadata } from "./page";

const saved = { ABOUT_DIR: process.env.ABOUT_DIR, POEMS_DIR: process.env.POEMS_DIR };

const published = (title: string, specimen: number) =>
  poemFile({ title, published: true, specimen, theme: "water", habitat: "placeholder", source: `${title}.md` });

beforeEach(() => {
  process.env.ABOUT_DIR = writePoemDir({
    "about.md":
      '---\nsource: "About the site.md"\n---\nFirst paragraph.\n\nSecond one.  With a double space.\n',
  });
  process.env.POEMS_DIR = writePoemDir({
    "a.md": published("A", 2),
    "b.md": published("B", 3),
    "c.md": poemFile({ title: "C", published: false }),
  });
});

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("AboutPage", () => {
  it("renders the About heading", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { name: "About" })).toBeInTheDocument();
  });

  it("renders each paragraph of the note, keeping double spaces", () => {
    const { container } = render(<AboutPage />);
    const paragraphs = [...container.querySelectorAll("p")].map((p) => p.textContent);
    expect(paragraphs).toEqual(["First paragraph.", "Second one.  With a double space."]);
  });

  it("shows the collector, range and published specimen count", () => {
    render(<AboutPage />);
    const terms = screen.getAllByRole("term").map((t) => t.textContent);
    const defs = screen.getAllByRole("definition").map((d) => d.textContent);
    expect(terms).toEqual(["Collector", "Range", "Specimens"]);
    expect(defs).toEqual(["Pete Lyons", "Massachusetts", "2, written across many years"]);
  });

  it("links back to the landing page", () => {
    render(<AboutPage />);
    expect(screen.getByRole("link", { name: "← psuedocod" })).toHaveAttribute("href", "/");
  });

  it("carries the copyright line in its footer", () => {
    render(<AboutPage />);
    expect(
      within(screen.getByRole("contentinfo")).getByText("© Pete Lyons · All rights reserved"),
    ).toBeInTheDocument();
  });

  it("sets the page title", () => {
    expect(metadata.title).toBe("About · psuedocod");
  });
});
