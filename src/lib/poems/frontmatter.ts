// A minimal frontmatter format: one `key: value` per line between `---` fences.
// Strings are written JSON-quoted; booleans and numbers are written bare.
// Parsing returns every value as a string, which callers validate.

const OPEN = /^---\r?\n/;
const CLOSE = /\r?\n---(?:\r?\n|$)/;

export function parseFrontmatter(text: string): {
  data: Record<string, string>;
  body: string;
} {
  const open = OPEN.exec(text);
  if (!open) return { data: {}, body: text };

  const rest = text.slice(open[0].length);
  const close = CLOSE.exec(`\n${rest}`);
  if (!close) return { data: {}, body: text };

  const header = rest.slice(0, Math.max(0, close.index - 1));
  const body = rest.slice(close.index - 1 + close[0].length);

  const data: Record<string, string> = {};
  for (const line of header.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    if (key) data[key] = parseValue(key, line.slice(colon + 1).trim());
  }
  return { data, body };
}

function parseValue(key: string, raw: string): string {
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    try {
      return String(JSON.parse(raw));
    } catch {
      throw new Error(
        `badly quoted value for "${key}": ${raw} (write inner quotes as \\")`,
      );
    }
  }
  return raw;
}

export function serializeFrontmatter(
  data: Record<string, string | number | boolean>,
  body: string,
): string {
  const lines = Object.entries(data).map(([key, value]) =>
    typeof value === "string"
      ? `${key}: ${JSON.stringify(value)}`
      : `${key}: ${value}`,
  );
  return `---\n${lines.join("\n")}\n---\n${body}`;
}
