import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { poemFile, writePoemDir } from "@/lib/poems/test-helpers";

import PoemPage, { dynamicParams, generateMetadata, generateStaticParams } from "./page";

const published = (
  title: string,
  specimen: number,
  theme: string,
  habitat: string,
  extra: Record<string, string> = {},
) =>
  poemFile(
    { title, published: true, specimen, theme, habitat, source: `${title}.md`, ...extra },
    "placeholder line\nanother placeholder\n",
  );

const propsFor = (slug: string) =>
  ({ params: Promise.resolve({ slug }) }) as PageProps<"/catalogue/[slug]">;

async function renderPoem(slug: string) {
  return render(await PoemPage(propsFor(slug)));
}

beforeAll(() => {
  process.env.POEMS_DIR = writePoemDir({
    "standup.md": published("Standup", 14, "work", "fluorescent"),
    "slack-tide.md": published("Slack Tide", 22, "water", "tidal"),
    "kitchen.md": published("Kitchen", 31, "love", "shared", {
      inscription: "for the kitchen table",
    }),
    "draft-poem.md": poemFile(
      { title: "Draft Poem", published: false, theme: "", habitat: "" },
      "unfinished placeholder\n",
    ),
  });
});

describe("PoemPage", () => {
  it("renders the plate for a water poem", async () => {
    await renderPoem("slack-tide");
    expect(screen.getByRole("heading", { name: "Slack Tide" })).toBeInTheDocument();
    expect(screen.getByText(/Specimen 022/)).toBeInTheDocument();
    expect(screen.getByText("Habitat: tidal")).toBeInTheDocument();
    expect(screen.getByText("Gadus fluvialis")).toBeInTheDocument();
    expect(screen.getByText("40 fathoms")).toBeInTheDocument();
    expect(screen.getByText("placeholder line")).toBeInTheDocument();
    expect(document.querySelector("[data-theme]")).toHaveAttribute("data-theme", "water");
    expect(
      screen.queryByText(/\b(water|nature|life|work|stress|love|wife)\b/i),
    ).toBeNull();
  });

  it("links previous, next and the register", async () => {
    await renderPoem("slack-tide");
    expect(screen.getByRole("link", { name: "← 014" })).toHaveAttribute(
      "href",
      "/catalogue/standup",
    );
    expect(screen.getByRole("link", { name: "031 →" })).toHaveAttribute(
      "href",
      "/catalogue/kitchen",
    );
    expect(screen.getByRole("link", { name: "Catalogue" })).toHaveAttribute(
      "href",
      "/catalogue",
    );
  });

  it("omits next on the highest specimen", async () => {
    await renderPoem("kitchen");
    expect(screen.queryByRole("link", { name: /→$/ })).toBeNull();
    expect(screen.getByRole("link", { name: "← 022" })).toBeInTheDocument();
  });

  it("omits previous on the lowest specimen", async () => {
    await renderPoem("standup");
    expect(screen.queryByRole("link", { name: /^←/ })).toBeNull();
  });

  it("shows the inscription", async () => {
    await renderPoem("kitchen");
    expect(screen.getByText("for the kitchen table")).toBeInTheDocument();
  });

  it("shows the work timestamp", async () => {
    await renderPoem("standup");
    expect(screen.getByText("09:14")).toBeInTheDocument();
  });

  it("shows no timestamp on other themes", async () => {
    await renderPoem("kitchen");
    expect(screen.queryByText("09:14")).toBeNull();
  });

  it("404s for drafts and unknown slugs", async () => {
    await expect(PoemPage(propsFor("draft-poem"))).rejects.toThrow();
    await expect(PoemPage(propsFor("nope"))).rejects.toThrow();
  });

  it("prebuilds only published poems", () => {
    expect(generateStaticParams()).toEqual([
      { slug: "kitchen" },
      { slug: "slack-tide" },
      { slug: "standup" },
    ]);
    expect(dynamicParams).toBe(false);
  });

  it("titles the page", async () => {
    expect((await generateMetadata(propsFor("slack-tide"))).title).toBe(
      "Slack Tide · psuedocod",
    );
  });
});
