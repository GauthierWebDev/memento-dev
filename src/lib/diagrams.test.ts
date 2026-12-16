import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DIAGRAMS_DIRECTORY, diagramHash, diagramPrefix, readRecordedHash } from "./diagrams";

const sources = readdirSync(DIAGRAMS_DIRECTORY, { recursive: true, encoding: "utf-8" }).filter((path) => path.endsWith(".mmd"));

describe("diagramPrefix", () => {
	it("dérive un préfixe d'identifiants unique et valide du nom du schéma", () => {
		expect(diagramPrefix("merise/mld-5")).toBe("diagram-merise-mld-5");
	});
});

describe("readRecordedHash", () => {
	it("lit l'empreinte de la source enregistrée en tête du SVG", () => {
		expect(readRecordedHash(`<!-- source-sha256: ${diagramHash("flowchart LR")} -->\n<svg></svg>`)).toBe(diagramHash("flowchart LR"));
		expect(readRecordedHash("<svg></svg>")).toBeUndefined();
	});
});

describe("schémas pré-rendus", () => {
	it("existent pour au moins une source", () => {
		expect(sources.length).toBeGreaterThan(0);
	});

	it.each(sources)("%s : le SVG correspond à la source (sinon lancer pnpm diagrams)", (source) => {
		const svg = readFileSync(join(DIAGRAMS_DIRECTORY, source.replace(/\.mmd$/, ".svg")), "utf-8");
		expect(readRecordedHash(svg)).toBe(diagramHash(readFileSync(join(DIAGRAMS_DIRECTORY, source), "utf-8")));
	});

	it.each(sources)("%s : chaque identifiant contient le préfixe du schéma, pour rester unique dans la page", (source) => {
		const svg = readFileSync(join(DIAGRAMS_DIRECTORY, source.replace(/\.mmd$/, ".svg")), "utf-8");
		const prefix = diagramPrefix(source.replace(/\.mmd$/, ""));
		const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1] ?? "");
		expect(ids.filter((id) => !id.includes(prefix))).toEqual([]);
	});
});
