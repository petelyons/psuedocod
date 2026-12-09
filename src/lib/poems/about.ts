// Pete's "About the site" note: kept in the repo as content/about.md, with a
// byte snapshot of the note in content/.source/about.md, like a poem's.
// The source folder is only ever read.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parseFrontmatter } from "./frontmatter.ts";

export const ABOUT_NOTE = "About the site.md";
export const ABOUT_SLUG = "about";

/** The folder holding about.md and its .source snapshot. */
export function aboutDir(): string {
  return process.env.ABOUT_DIR ?? path.join(process.cwd(), "content");
}

/** The about text, one string per paragraph; internal spacing kept as written. */
export function loadAbout(dir: string = aboutDir()): string[] {
  const { body } = parseFrontmatter(readFileSync(path.join(dir, `${ABOUT_SLUG}.md`), "utf8"));
  return body
    .split(/\n[ \t]*\n/)
    .map((paragraph) => paragraph.replace(/^\n+/, "").trimEnd())
    .filter(Boolean);
}

/** After an edit has been applied by hand to about.md, refresh its snapshot. */
export function acceptAbout(sourceDir: string, dir: string): void {
  const aboutPath = path.join(dir, `${ABOUT_SLUG}.md`);
  if (!existsSync(aboutPath)) throw new Error(`no about page at ${aboutPath}`);
  const notePath = path.join(sourceDir, ABOUT_NOTE);
  if (!existsSync(notePath)) throw new Error(`source note missing: ${ABOUT_NOTE}`);
  mkdirSync(path.join(dir, ".source"), { recursive: true });
  copyFileSync(notePath, path.join(dir, ".source", `${ABOUT_SLUG}.md`));
}
