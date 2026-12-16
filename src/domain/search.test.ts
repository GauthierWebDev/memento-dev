import { describe, expect, it } from "vitest";
import { cleanResultUrl, groupByTechno } from "./search";

describe("cleanResultUrl", () => {
	it("retire l'extension .html des fichiers générés", () => {
		expect(cleanResultUrl("/docs/react/hooks.html")).toBe("/docs/react/hooks");
	});

	it("conserve l'ancre d'un sous-résultat", () => {
		expect(cleanResultUrl("/docs/react/hooks.html#useeffect")).toBe("/docs/react/hooks#useeffect");
	});

	it("ramène index.html à la racine", () => {
		expect(cleanResultUrl("/index.html")).toBe("/");
	});
});

describe("groupByTechno", () => {
	it("regroupe par techno dans l'ordre d'apparition, sans techno en dernier", () => {
		const groups = groupByTechno([
			{ id: "a", techno: "React" },
			{ id: "b", techno: undefined },
			{ id: "c", techno: "Merise" },
			{ id: "d", techno: "React" },
		]);
		expect(groups).toEqual([
			{ label: "React", items: [{ id: "a", techno: "React" }, { id: "d", techno: "React" }] },
			{ label: "Merise", items: [{ id: "c", techno: "Merise" }] },
			{ label: "Autres pages", items: [{ id: "b", techno: undefined }] },
		]);
	});
});
