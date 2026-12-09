import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { poemFile, writePoemDir } from "@/lib/poems/test-helpers";

import Home from "./page";

const published = (title: string, specimen: number, theme: string) =>
  poemFile({ title, published: true, specimen, theme, habitat: "placeholder", source: `${title}.md` });

const savedPoemsDir = process.env.POEMS_DIR;

afterEach(() => {
  if (savedPoemsDir === undefined) delete process.env.POEMS_DIR;
  else process.env.POEMS_DIR = savedPoemsDir;
});

describe("Home", () => {
  it("renders the project name", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "psuedocod" }),
    ).toBeInTheDocument();
  });

  it("renders the specimen image at its natural dimensions", () => {
    render(<Home />);

    const image = screen.getByRole("img", { name: /atlantic cod/i });

    expect(image).toHaveAttribute("width", "1672");
    expect(image).toHaveAttribute("height", "941");
  });

  it("links to the catalogue with the published count", () => {
    process.env.POEMS_DIR = writePoemDir({
      "a.md": published("A", 2, "work"),
      "b.md": published("B", 3, "water"),
      "c.md": published("C", 4, "love"),
      "d.md": poemFile({ title: "Draft", published: false }),
    });
    render(<Home />);

    expect(
      screen.getByRole("link", { name: "Catalogue · 3 specimens" }),
    ).toHaveAttribute("href", "/catalogue");
  });

  it("uses the singular for one published poem", () => {
    process.env.POEMS_DIR = writePoemDir({ "a.md": published("A", 2, "work") });
    render(<Home />);

    expect(
      screen.getByRole("link", { name: "Catalogue · 1 specimen" }),
    ).toBeInTheDocument();
  });

  it("shows no catalogue link when nothing is published", () => {
    process.env.POEMS_DIR = writePoemDir({});
    render(<Home />);

    expect(screen.queryByRole("link", { name: /catalogue/i })).toBeNull();
  });
  it("links to the about page, even with nothing published", () => {
    process.env.POEMS_DIR = writePoemDir({});
    render(<Home />);
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  });
});
