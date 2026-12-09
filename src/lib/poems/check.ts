// Compare the Obsidian folder against the snapshots taken at import. Reports
// only: it never writes to either folder and never applies a change.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { createTwoFilesPatch } from "diff";

import { ABOUT_NOTE, ABOUT_SLUG } from "./about.ts";
import { parseFrontmatter } from "./frontmatter.ts";
import { knownSources, listNotes } from "./importer.ts";

export interface CheckReport {
  edited: { slug: string; source: string; published: boolean; diff: string }[];
  new: string[];
  missing: { slug: string; source: string }[];
}

/** The diff from a snapshot to its note, or null when they match byte for byte. */
function noteDiff(notePath: string, snapshotPath: string, from: string, to: string): string | null {
  const note = readFileSync(notePath);
  const snapshot = existsSync(snapshotPath) ? readFileSync(snapshotPath) : Buffer.alloc(0);
  if (note.equals(snapshot)) return null;
  return createTwoFilesPatch(from, to, snapshot.toString("utf8"), note.toString("utf8"));
}

/**
 * Poems are checked against their snapshots in poemsDir. When aboutDir is
 * given and holds about.md, the about note is checked too, as slug "about".
 */
export function checkNotes(sourceDir: string, poemsDir: string, aboutDir?: string): CheckReport {
  const notes = new Set(listNotes(sourceDir));
  const known = knownSources(poemsDir);
  const report: CheckReport = { edited: [], new: [], missing: [] };

  const bySlug = [...known].sort(([, a], [, b]) => a.localeCompare(b));
  for (const [source, slug] of bySlug) {
    if (!notes.has(source)) {
      report.missing.push({ slug, source });
      continue;
    }
    const diff = noteDiff(
      path.join(sourceDir, source),
      path.join(poemsDir, ".source", `${slug}.md`),
      `snapshot/${slug}.md`,
      `obsidian/${source}`,
    );
    if (diff === null) continue;

    const { data } = parseFrontmatter(readFileSync(path.join(poemsDir, `${slug}.md`), "utf8"));
    report.edited.push({ slug, source, published: data.published === "true", diff });
  }

  if (aboutDir && existsSync(path.join(aboutDir, `${ABOUT_SLUG}.md`))) {
    const notePath = path.join(sourceDir, ABOUT_NOTE);
    if (!existsSync(notePath)) {
      report.missing.push({ slug: ABOUT_SLUG, source: ABOUT_NOTE });
    } else {
      const diff = noteDiff(
        notePath,
        path.join(aboutDir, ".source", `${ABOUT_SLUG}.md`),
        `snapshot/${ABOUT_SLUG}.md`,
        `obsidian/${ABOUT_NOTE}`,
      );
      if (diff !== null) {
        report.edited.push({ slug: ABOUT_SLUG, source: ABOUT_NOTE, published: true, diff });
      }
    }
  }

  report.new = [...notes].filter((note) => !known.has(note));
  return report;
}

export function formatReport(report: CheckReport): string {
  const { edited, new: fresh, missing } = report;
  if (!edited.length && !fresh.length && !missing.length) {
    return "Nothing has changed in Obsidian since the last import.";
  }

  const sections: string[] = [];
  if (edited.length) {
    sections.push(
      [
        `Edited (${edited.length})`,
        "Apply each change to its repo copy by hand (content/poems/<slug>.md, or content/about.md for about), then run: pnpm poems:accept <slug>",
        ...edited.map(
          (e) => `\n${e.slug}${e.published ? "" : " (draft)"}  ← ${e.source}\n${e.diff.trimEnd()}`,
        ),
      ].join("\n"),
    );
  }
  if (fresh.length) {
    sections.push(
      [
        `New (${fresh.length})`,
        'Import with: pnpm poems:import "<Note.md>"',
        ...fresh.map((note) => `  ${note}`),
      ].join("\n"),
    );
  }
  if (missing.length) {
    sections.push(
      [
        `Missing (${missing.length})`,
        "These poems' notes were deleted or renamed in Obsidian.",
        ...missing.map((m) => `  ${m.slug}  ← ${m.source}`),
      ].join("\n"),
    );
  }
  return sections.join("\n\n");
}
