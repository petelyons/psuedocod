import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { serializeFrontmatter } from "./frontmatter.ts";

/** Writes `files` (relative path → text) into a fresh temp dir and returns its path. */
export function writePoemDir(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "poems-"));
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(dir, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return dir;
}

export function poemFile(
  fields: Record<string, string | number | boolean>,
  body = "placeholder line\n",
): string {
  return serializeFrontmatter(fields, body);
}
