// Local poem tooling. Runs on Pete's Mac with plain node (type stripping):
//   pnpm poems:import "<Note.md>" | --all
//   pnpm poems:accept <slug> | about
//   pnpm poems:check
// POEMS_SOURCE (from .env.local) names the Obsidian folder, which is only read.

import { existsSync, statSync } from "node:fs";
import path from "node:path";

import { ABOUT_SLUG, acceptAbout } from "../src/lib/poems/about.ts";
import { checkNotes, formatReport } from "../src/lib/poems/check.ts";
import { acceptNote, importAll, importNote } from "../src/lib/poems/importer.ts";

const CONTENT_DIR = path.join(import.meta.dirname, "..", "content");
const POEMS_DIR = path.join(CONTENT_DIR, "poems");

const USAGE = `usage: poems import "<Note.md>" | poems import --all | poems accept <slug> | poems accept about | poems check`;

class CliError extends Error {}

function sourceDir(): string {
  const dir = process.env.POEMS_SOURCE;
  if (!dir) throw new CliError("POEMS_SOURCE is not set — add it to .env.local");
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new CliError(`POEMS_SOURCE does not exist: ${dir}`);
  }
  return dir;
}

function printImport(slug: string, flags: string[]) {
  console.log(slug);
  for (const flag of flags) console.log(`  - ${flag}`);
}

function main(args: string[]) {
  const [command, arg] = args;
  switch (command) {
    case "import": {
      if (!arg) throw new CliError(USAGE);
      const src = sourceDir();
      if (arg === "--all") {
        const results = importAll(src, POEMS_DIR);
        let failed = 0;
        for (const result of results) {
          if ("error" in result) {
            failed++;
            console.error(`NOT IMPORTED ${result.filename}: ${result.error}`);
          } else {
            printImport(result.slug, result.flags);
          }
        }
        const n = results.length - failed;
        console.log(`Imported ${n} ${n === 1 ? "note as a draft" : "notes as drafts"}.`);
        if (failed) throw new CliError(`${failed} note${failed === 1 ? "" : "s"} not imported; see above.`);
      } else {
        const { slug, flags } = importNote(src, POEMS_DIR, arg);
        printImport(slug, flags);
      }
      return;
    }
    case "accept": {
      if (!arg) throw new CliError(USAGE);
      if (arg === ABOUT_SLUG) acceptAbout(sourceDir(), CONTENT_DIR);
      else acceptNote(sourceDir(), POEMS_DIR, arg);
      console.log(`Accepted ${arg}: snapshot refreshed.`);
      return;
    }
    case "check": {
      console.log(formatReport(checkNotes(sourceDir(), POEMS_DIR, CONTENT_DIR)));
      return;
    }
    default:
      throw new CliError(USAGE);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
