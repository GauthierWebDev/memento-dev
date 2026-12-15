import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf-8");

function readThemeColors(theme: "dark" | "light"): Record<string, string> {
	const block = css.match(new RegExp(`\\[data-theme="${theme}"\\][^{]*\\{([^}]*)\\}`))?.[1] ?? "";
	return Object.fromEntries([...block.matchAll(/--(color-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((match) => [match[1], match[2]]));
}

// Paires texte / fond utilisées dans l'interface, avec le ratio WCAG 2.2 AA attendu.
const pairs = [
	["color-text", "color-bg", 4.5],
	["color-text", "color-surface", 4.5],
	["color-text-muted", "color-bg", 4.5],
	["color-text-muted", "color-surface", 4.5],
	["color-accent-text", "color-bg", 4.5],
	["color-accent-text", "color-surface", 4.5],
	["color-on-accent", "color-accent", 4.5],
	["color-focus", "color-bg", 3],
	["color-border-strong", "color-bg", 3],
] as const;

describe("contrastRatio", () => {
	it("vaut 21 entre le noir et le blanc", () => {
		expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
	});

	it("vaut 1 entre deux couleurs identiques", () => {
		expect(contrastRatio("#7c3aed", "#7c3aed")).toBe(1);
	});
});

describe.each(["dark", "light"] as const)("thème %s", (theme) => {
	const colors = readThemeColors(theme);

	it.each(pairs)("%s sur %s respecte un ratio de %d:1", (foreground, background, minimum) => {
		expect(colors[foreground], foreground).toBeDefined();
		expect(colors[background], background).toBeDefined();
		expect(contrastRatio(colors[foreground] ?? "", colors[background] ?? "")).toBeGreaterThanOrEqual(minimum);
	});
});
