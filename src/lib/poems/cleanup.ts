// Mechanical, formatting-only cleanup for an imported note. Never changes a
// poem's wording, punctuation, spelling or line breaks. Anything that needs a
// judgement (emphasis markers, escapes, inscriptions) is flagged, not changed.

const SMALL_WORDS = new Set(["a", "an", "the", "of", "and", "or", "in", "on", "at", "to", "for"]);

export function titleFromFilename(filename: string): { title: string; flags: string[] } {
  const base = filename.replace(/\.md$/i, "");
  if (!/[A-Z]/.test(base) || base !== base.toUpperCase()) {
    return { title: base, flags: [] };
  }
  const words = base.toLowerCase().split(" ");
  const title = words
    .map((word, i) =>
      i > 0 && i < words.length - 1 && SMALL_WORDS.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
  return { title, flags: ["title was all caps"] };
}

const isBlank = (line: string) => line.trim() === "";

export function cleanupNote(raw: string, title: string): { body: string; flags: string[] } {
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""));

  const first = lines.findIndex((line) => !isBlank(line));
  if (
    first !== -1 &&
    lines[first].replace(/[*_#]/g, "").trim().toLowerCase() === title.trim().toLowerCase()
  ) {
    lines.splice(first, 1);
  }

  const stanzas: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (isBlank(line)) {
      if (current.length) stanzas.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) stanzas.push(current);

  const body = stanzas.length
    ? `${stanzas.map((stanza) => stanza.join("\n")).join("\n\n")}\n`
    : "";

  const flags: string[] = [];
  if (/[*_]/.test(body)) flags.push("uses bold or italic markers");
  const escapes = [...new Set(body.match(/\\[\\`*_{}[\]()#+\-.!$|~>]/g) ?? [])];
  if (escapes.length) flags.push(`contains Markdown escapes (${escapes.join(" ")})`);
  const last = stanzas.at(-1);
  if (stanzas.length >= 2 && last?.length === 1) {
    flags.push(`possible inscription: "${last[0].trim()}"`);
  }
  return { body, flags };
}
