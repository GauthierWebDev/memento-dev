const HEX_DIGITS = 4;

const hex = (codepoint: number) => codepoint.toString(16).toUpperCase().padStart(HEX_DIGITS, "0");

/** Code points of a CSS `unicode-range` value made of single values and intervals. */
export function parseUnicodeRange(range: string): number[] {
  return range
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap((part) => {
      const [start = "", end = start] = part.replace(/^U\+/i, "").split("-");
      const first = Number.parseInt(start, 16);
      const last = Number.parseInt(end, 16);
      return Array.from({ length: last - first + 1 }, (_, offset) => first + offset);
    });
}

/** CSS `unicode-range` value of a set of code points, consecutive ones merged into intervals. */
export function formatUnicodeRange(codepoints: Iterable<number>): string {
  const sorted = [...new Set(codepoints)].sort((left, right) => left - right);
  const intervals: [number, number][] = [];
  for (const codepoint of sorted) {
    const last = intervals.at(-1);
    if (last && codepoint === last[1] + 1) last[1] = codepoint;
    else intervals.push([codepoint, codepoint]);
  }
  return intervals
    .map(([first, last]) => (first === last ? `U+${hex(first)}` : `U+${hex(first)}-${hex(last)}`))
    .join(", ");
}

/** Code points of a text, in order, characters beyond the basic plane included. */
export function codepointsOf(text: string): number[] {
  return Array.from(text, (character) => character.codePointAt(0) as number);
}
