// A story's TL;DR is stored as a few lines of plain text, so an editor can type one in
// the article form without any special tool:
//
//   The whole story in a sentence or two.        ← the gist (lines before the first list item)
//   - First point                                 ← up to a handful of points
//   - Second point
//   > What the reader should do                   ← one closing line of advice
//
// Anything missing is simply left out of the panel.

export type Tldr = { gist: string; points: string[]; action: string | null };

export function parseTldr(text: string | null | undefined): Tldr | null {
  const lines = (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const gist: string[] = [];
  const points: string[] = [];
  let action: string | null = null;
  for (const l of lines) {
    if (l.startsWith("- ")) points.push(l.slice(2).trim());
    else if (l.startsWith("> ")) action = l.slice(2).trim();
    else if (points.length === 0 && !action) gist.push(l);
    // A stray plain line after the list reads as one more point rather than being lost.
    else points.push(l);
  }
  if (gist.length === 0 && points.length === 0) return null;
  return { gist: gist.join(" "), points, action };
}

/** The same shape the data file uses, written out as stored text. */
export function formatTldr(t: { gist: string; points: string[]; action?: string | null }): string {
  return [t.gist, ...t.points.map((p) => `- ${p}`), ...(t.action ? [`> ${t.action}`] : [])].join("\n");
}
