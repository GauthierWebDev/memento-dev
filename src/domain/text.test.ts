import { describe, expect, it } from "vitest";
import { readingTimeInMinutes, stripEmoji } from "./text";

describe("readingTimeInMinutes", () => {
	it("compte 200 mots par minute en arrondissant au supérieur", () => {
		expect(readingTimeInMinutes(Array(201).fill("mot").join(" "))).toBe(2);
	});

	it("renvoie au moins une minute", () => {
		expect(readingTimeInMinutes("")).toBe(1);
	});

	it("ignore les lignes d'import et les balises de composants", () => {
		const body = ['import Callout from "./Callout";', '<Callout type="note" title="Titre">', "un deux trois", "</Callout>"].join("\n");
		expect(readingTimeInMinutes(body, 3)).toBe(1);
		expect(readingTimeInMinutes(`${body}\nquatre`, 3)).toBe(2);
	});
});

describe("stripEmoji", () => {
	it("retire les emojis et les espaces qu'ils laissent", () => {
		expect(stripEmoji("🎣 Qu'est-ce qu'un hook ?")).toBe("Qu'est-ce qu'un hook ?");
		expect(stripEmoji("Fin 🙏")).toBe("Fin");
	});

	it("retire les emojis composés", () => {
		expect(stripEmoji("👩‍💻 Dev ❤️ CSS")).toBe("Dev CSS");
	});

	it("conserve la ponctuation et les caractères accentués", () => {
		expect(stripEmoji("Balise <head> : « œuvre » à 100 %")).toBe("Balise <head> : « œuvre » à 100 %");
	});
});
