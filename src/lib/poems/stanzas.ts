const BLANK = /^\s*$/;

/** Splits a poem body into stanzas on blank lines; each line is kept exactly. */
export function toStanzas(body: string): string[][] {
  const stanzas: string[][] = [];
  let current: string[] = [];
  for (const line of body.split(/\r?\n/)) {
    if (BLANK.test(line)) {
      if (current.length) stanzas.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length) stanzas.push(current);
  return stanzas;
}

/** True when the poem sets its own indentation on any line. */
export function hasOwnIndent(body: string): boolean {
  return body.split(/\r?\n/).some((line) => !BLANK.test(line) && /^\s/.test(line));
}
