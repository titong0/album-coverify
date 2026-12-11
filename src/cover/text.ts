/**
 * Split `text` into lines of at most `maxChars` characters, breaking on spaces.
 * Words longer than `maxChars` get a line of their own.
 */
export function wrapText(text: string, maxChars: number): string[] {
  if (!(maxChars > 0)) return [text];
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current || lines.length === 0) lines.push(current);
  return lines;
}

/** Font size in px from a CSS font shorthand like "bold 60px Helvetica". */
export function fontSizeOf(font: string): number {
  const match = /(\d+(?:\.\d+)?)px/.exec(font);
  return match ? parseFloat(match[1]) : 10;
}
