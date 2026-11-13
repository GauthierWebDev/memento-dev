const HEXADECIMAL_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function expandShortNotation(hexadecimal: string): string {
  if (hexadecimal.length !== 3) return hexadecimal;
  return [...hexadecimal].map((digit) => digit + digit).join("");
}

function toLinearChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance as defined by WCAG 2.x. */
function relativeLuminance(color: string): number {
  if (!HEXADECIMAL_COLOR.test(color)) {
    throw new Error(`Expected a hexadecimal color, received "${color}".`);
  }

  const digits = expandShortNotation(color.slice(1));
  const [red, green, blue] = [0, 2, 4].map((offset) =>
    toLinearChannel(Number.parseInt(digits.slice(offset, offset + 2), 16)),
  ) as [number, number, number];

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG contrast ratio between two hexadecimal colors, from 1 to 21. */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  ) as [number, number];

  return (lighter + 0.05) / (darker + 0.05);
}
