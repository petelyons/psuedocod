// Import notes from the Obsidian folder into the repo, and accept later edits.
// The source folder is only ever read.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { ABOUT_NOTE, ABOUT_SLUG } from "./about.ts";
import { cleanupNote, titleFromFilename } from "./cleanup.ts";
import { parseFrontmatter, serializeFrontmatter } from "./frontmatter.ts";
import { slugify } from "./slug.ts";

const SNAPSHOTS = ".source";

/**
 * `*.md` poem notes directly in the folder; no dotfiles, subfolders, other
 * files, or the about note (which about.ts tracks).
 */
export function listNotes(sourceDir: string): string[] {
  return readdirSync(sourceDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith(".") && e.name.endsWith(".md") && e.name !== ABOUT_NOTE)
    .map((e) => e.name)
    .sort();
}

/** source filename → slug, for every poem in the repo, published or not. */
export function knownSources(poemsDir: string): Map<string, string> {
  const sources = new Map<string, string>();
  for (const e of readdirSync(poemsDir, { withFileTypes: true })) {
    if (!e.isFile() || !e.name.endsWith(".md")) continue;
    let data: Record<string, string>;
    try {
      ({ data } = parseFrontmatter(readFileSync(path.join(poemsDir, e.name), "utf8")));
    } catch (error) {
      throw new Error(`${e.name}: ${(error as Error).message}`);
    }
    if (data.source) sources.set(data.source, e.name.slice(0, -".md".length));
  }
  return sources;
}

export function importNote(
  sourceDir: string,
  poemsDir: string,
  filename: string,
): { slug: string; flags: string[] } {
  const { title, flags: titleFlags } = titleFromFilename(filename);
  const slug = slugify(title);
  if (slug === ABOUT_SLUG) {
    throw new Error(`"${ABOUT_SLUG}" is reserved for the about page (from ${filename})`);
  }
  const poemPath = path.join(poemsDir, `${slug}.md`);
  const snapshotPath = path.join(poemsDir, SNAPSHOTS, `${slug}.md`);
  if (existsSync(poemPath) || existsSync(snapshotPath)) {
    throw new Error(`poem "${slug}" already exists (from ${filename})`);
  }

  const notePath = path.join(sourceDir, filename);
  const { body, flags } = cleanupNote(readFileSync(notePath, "utf8"), title);

  mkdirSync(path.dirname(snapshotPath), { recursive: true });
  copyFileSync(notePath, snapshotPath);
  writeFileSync(
    poemPath,
    serializeFrontmatter(
      { title, published: false, specimen: "", theme: "", habitat: "", source: filename },
      body,
    ),
  );
  return { slug, flags: [...titleFlags, ...flags] };
}

export type ImportResult =
  | { filename: string; slug: string; flags: string[] }
  | { filename: string; error: string };

/**
 * Imports every note that no repo poem names as its source. A note that can't
 * be imported (a slug clash) is reported in place and the rest carry on.
 */
export function importAll(sourceDir: string, poemsDir: string): ImportResult[] {
  const known = knownSources(poemsDir);
  return listNotes(sourceDir)
    .filter((filename) => !known.has(filename))
    .map((filename) => {
      try {
        return { filename, ...importNote(sourceDir, poemsDir, filename) };
      } catch (error) {
        return { filename, error: (error as Error).message };
      }
    });
}

/** After an edit has been applied by hand, refresh the poem's snapshot. */
export function acceptNote(sourceDir: string, poemsDir: string, slug: string): void {
  const poemPath = path.join(poemsDir, `${slug}.md`);
  if (!existsSync(poemPath)) throw new Error(`no poem "${slug}" in ${poemsDir}`);

  const { source } = parseFrontmatter(readFileSync(poemPath, "utf8")).data;
  const notePath = path.join(sourceDir, source ?? "");
  if (!source || !existsSync(notePath)) {
    throw new Error(`source note missing: ${source || "(no source field)"}`);
  }
  mkdirSync(path.join(poemsDir, SNAPSHOTS), { recursive: true });
  copyFileSync(notePath, path.join(poemsDir, SNAPSHOTS, `${slug}.md`));
}
