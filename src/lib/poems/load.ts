import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parseFrontmatter } from "./frontmatter.ts";
import { THEMES } from "./themes.ts";
import type { Poem, Theme } from "./types.ts";

export class PoemValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PoemValidationError";
  }
}

const REQUIRED = ["title", "specimen", "theme", "habitat", "source"] as const;

export function poemsDir(): string {
  return process.env.POEMS_DIR ?? path.join(process.cwd(), "content/poems");
}

/** Published poems only, highest specimen first. Throws on an invalid published poem. */
export function loadPoems(dir: string = poemsDir()): Poem[] {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name)
    .sort();

  const poems: Poem[] = [];
  const bySpecimen = new Map<number, string>();

  for (const file of files) {
    let parsed: ReturnType<typeof parseFrontmatter>;
    try {
      parsed = parseFrontmatter(readFileSync(path.join(dir, file), "utf8"));
    } catch (error) {
      throw new PoemValidationError(`${file}: ${(error as Error).message}`);
    }
    const { data, body } = parsed;
    if (data.published !== "true") continue;

    const poem = toPoem(file, data, body);
    const clash = bySpecimen.get(poem.specimen);
    if (clash) {
      throw new PoemValidationError(
        `duplicate specimen ${poem.specimen} in ${clash} and ${file}`,
      );
    }
    bySpecimen.set(poem.specimen, file);
    poems.push(poem);
  }

  return poems.sort((a, b) => b.specimen - a.specimen);
}

function toPoem(file: string, data: Record<string, string>, body: string): Poem {
  for (const field of REQUIRED) {
    if (!data[field]) {
      throw new PoemValidationError(`${file}: missing required field "${field}"`);
    }
  }

  if (!/^\d+$/.test(data.specimen)) {
    throw new PoemValidationError(
      `${file}: specimen must be a whole number, got "${data.specimen}"`,
    );
  }
  const specimen = Number(data.specimen);
  if (specimen < 2) {
    throw new PoemValidationError(
      `${file}: specimen must be 2 or higher (001 is the fish)`,
    );
  }

  if (!Object.hasOwn(THEMES, data.theme)) {
    throw new PoemValidationError(`${file}: unknown theme "${data.theme}"`);
  }

  const poem: Poem = {
    slug: file.slice(0, -".md".length),
    title: data.title,
    specimen,
    theme: data.theme as Theme,
    habitat: data.habitat,
    source: data.source,
    body,
  };
  if (data.inscription) poem.inscription = data.inscription;
  return poem;
}

export function getPoem(slug: string, dir?: string): Poem | undefined {
  return loadPoems(dir).find((poem) => poem.slug === slug);
}

/** previous is the next-lower specimen number, next the next-higher. */
export function getNeighbours(
  slug: string,
  dir?: string,
): { previous?: Poem; next?: Poem } {
  const poems = loadPoems(dir); // highest specimen first
  const i = poems.findIndex((poem) => poem.slug === slug);
  if (i === -1) return {};
  const neighbours: { previous?: Poem; next?: Poem } = {};
  if (i + 1 < poems.length) neighbours.previous = poems[i + 1];
  if (i > 0) neighbours.next = poems[i - 1];
  return neighbours;
}
