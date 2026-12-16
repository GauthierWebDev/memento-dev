import { describe, expect, it } from "vitest";
import { readingProgress } from "./reading-progress";

describe("readingProgress", () => {
	it("vaut 0 tant que le haut de l'article n'a pas dépassé le haut de l'écran", () => {
		expect(readingProgress({ contentTop: 200, contentHeight: 3000, viewportHeight: 800 })).toBe(0);
	});

	it("suit la part de l'article déjà défilée", () => {
		// 2200 px à faire défiler : à mi-chemin, la moitié est lue.
		expect(readingProgress({ contentTop: -1100, contentHeight: 3000, viewportHeight: 800 })).toBe(0.5);
	});

	it("vaut 1 une fois la fin de l'article atteinte, sans dépasser", () => {
		expect(readingProgress({ contentTop: -2200, contentHeight: 3000, viewportHeight: 800 })).toBe(1);
		expect(readingProgress({ contentTop: -5000, contentHeight: 3000, viewportHeight: 800 })).toBe(1);
	});

	it("vaut 1 quand l'article tient entièrement dans l'écran", () => {
		expect(readingProgress({ contentTop: 100, contentHeight: 600, viewportHeight: 800 })).toBe(1);
	});
});
