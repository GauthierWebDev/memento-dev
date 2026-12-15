import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, readableTextOn } from "./contrast";

const technoColors = [...readFileSync(new URL("../../content/technos.yaml", import.meta.url), "utf-8").matchAll(/color:\s*"(#[0-9a-f]{6})"/gi)].map(
	(match) => match[1] ?? "",
);

describe("readableTextOn", () => {
	it("choisit un texte foncé sur une couleur claire et un texte blanc sur une couleur sombre", () => {
		expect(readableTextOn("#f7df1e")).not.toBe("#ffffff");
		expect(readableTextOn("#2965f1")).toBe("#ffffff");
	});

	it.each(technoColors)("garde un contraste AA pour l'étiquette de la techno %s", (color) => {
		expect(contrastRatio(readableTextOn(color), color)).toBeGreaterThanOrEqual(4.5);
	});
});
