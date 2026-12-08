// Compare the Obsidian folder against the snapshots taken at import. Reports
// only: it never writes to either folder and never applies a change.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { createTwoFilesPatch } from "diff";

import { parseFrontmatter } from "./frontmatter.ts";
import { knownSources, listNotes } from "./importer.ts";

export interface CheckReport {
  edited: { slug: string; source: string; published: boolean; diff: string }[];
  new: string[];
  missing: { slug: string; source: string }[];
}

export function checkNotes(sourceDir: string, poemsDir: string): CheckReport {
  const notes = new Set(listNotes(sourceDir));
  const known = knownSources(poemsDir);
  const report: CheckReport = { edited: [], new: [], missing: [] };

  const bySlug = [...known].sort(([, a], [, b]) => a.localeCompare(b));
  for (const [source, slug] of bySlug) {
    if (!notes.has(source)) {
      report.missing.push({ slug, source });
      continue;
    }
    const note = readFileSync(path.join(sourceDir, source));
    const snapshotPath = path.join(poemsDir, ".source", `${slug}.md`);
    const snapshot = existsSync(snapshotPath) ? readFileSync(snapshotPath) : Buffer.alloc(0);
    if (note.equals(snapshot)) continue;

    const { data } = parseFrontmatter(readFileSync(path.join(poemsDir, `${slug}.md`), "utf8"));
    report.edited.push({
      slug,
      source,
      published: data.published === "true",
      diff: createTwoFilesPatch(
        `snapshot/${slug}.md`,
        `obsidian/${source}`,
        snapshot.toString("utf8"),
        note.toString("utf8"),
      ),
    });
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
        "Apply each change to content/poems/<slug>.md by hand, then run: pnpm poems:accept <slug>",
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
