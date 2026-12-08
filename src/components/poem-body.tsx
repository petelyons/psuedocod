import type { ReactNode } from "react";

import { hasOwnIndent, toStanzas } from "@/lib/poems/stanzas.ts";

// Emphasis counts only when the marked text starts and ends with a non-space
// character, so "5 * 3 * 2" and a lone "*" stay literal.
const EMPHASIS = /\*\*(\S(?:.*?\S)?)\*\*|\*(\S(?:.*?\S)?)\*/g;

function renderLine(line: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(EMPHASIS)) {
    if (match.index > last) parts.push(line.slice(last, match.index));
    parts.push(
      match[1] !== undefined ? (
        <strong key={match.index}>{match[1]}</strong>
      ) : (
        <em key={match.index}>{match[2]}</em>
      ),
    );
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

export function PoemBody({ body }: { body: string }) {
  return (
    <div data-poem="" data-swell={hasOwnIndent(body) ? "off" : "on"}>
      {toStanzas(body).map((stanza, i) => (
        <p data-stanza="" key={i}>
          {stanza.map((line, j) => (
            <span data-line="" key={j}>
              {renderLine(line)}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
