// Luminance relative et ratio de contraste selon la définition WCAG 2.2.
function relativeLuminance(hexColor: string): number {
	const channels = [1, 3, 5].map((start) => Number.parseInt(hexColor.slice(start, start + 2), 16) / 255);
	const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
		channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
	);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: string, background: string): number {
	const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort((first, second) => second - first);
	return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

const LIGHT_TEXT = "#ffffff";
const DARK_TEXT = "#10111f";

/** Couleur de texte (blanc ou quasi noir) la plus lisible sur un fond donné, pour les étiquettes colorées. */
export function readableTextOn(background: string): string {
	return contrastRatio(LIGHT_TEXT, background) >= contrastRatio(DARK_TEXT, background) ? LIGHT_TEXT : DARK_TEXT;
}
