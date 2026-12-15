import { describe, expect, it } from "vitest";
import { countDocsByDomain, docDomains, latestDocs, seriesNeighbours, visibleDomains, type DocSummary, type Techno } from "./catalog";

const technos: Techno[] = [
	{ id: "react", title: "React", domains: ["front-end"], color: "#61dafb", status: "published" },
	{ id: "merise", title: "Merise", domains: ["base-de-donnees", "conception"], color: "#34d399", status: "published" },
	{ id: "php", title: "PHP", domains: ["back-end"], color: "#777bb4", status: "planned" },
];

function doc(overrides: Partial<DocSummary> & Pick<DocSummary, "id" | "techno" | "order">): DocSummary {
	return { title: overrides.id, description: "", updatedAt: new Date("2025-01-01"), ...overrides };
}

const docs = [
	doc({ id: "react", techno: "react", order: 1 }),
	doc({ id: "react/jsx", techno: "react", order: 3, updatedAt: new Date("2025-06-01") }),
	doc({ id: "react/initialisation", techno: "react", order: 2 }),
	doc({ id: "merise", techno: "merise", order: 1, updatedAt: new Date("2025-03-01") }),
	doc({ id: "merise/mcd", techno: "merise", order: 2, domains: ["conception"] }),
];

describe("docDomains", () => {
	it("hérite des domaines de la techno, le premier étant le principal", () => {
		expect(docDomains(docs[3]!, technos)).toEqual(["base-de-donnees", "conception"]);
	});

	it("utilise les domaines de la doc quand elle les redéfinit", () => {
		expect(docDomains(docs[4]!, technos)).toEqual(["conception"]);
	});
});

describe("countDocsByDomain", () => {
	it("compte une doc dans chacun de ses domaines", () => {
		const counts = countDocsByDomain(docs, technos);
		expect(counts.get("front-end")).toBe(3);
		expect(counts.get("base-de-donnees")).toBe(1);
		expect(counts.get("conception")).toBe(2);
		expect(counts.get("back-end")).toBeUndefined();
	});
});

describe("visibleDomains", () => {
	it("cache les domaines sans doc publiée et trie par ordre", () => {
		const domains = [
			{ id: "conception", title: "Conception", description: "", order: 4 },
			{ id: "back-end", title: "Back-end", description: "", order: 3 },
			{ id: "front-end", title: "Front-end", description: "", order: 1 },
		];
		expect(visibleDomains(domains, docs, technos).map((domain) => domain.id)).toEqual(["front-end", "conception"]);
	});
});

describe("seriesNeighbours", () => {
	it("renvoie la doc précédente et suivante dans la série, triée par ordre", () => {
		const { previous, next } = seriesNeighbours(docs, docs[2]!);
		expect(previous?.id).toBe("react");
		expect(next?.id).toBe("react/jsx");
	});

	it("n'a pas de précédente pour la première doc ni de suivante pour la dernière", () => {
		expect(seriesNeighbours(docs, docs[0]!).previous).toBeUndefined();
		expect(seriesNeighbours(docs, docs[1]!).next).toBeUndefined();
	});

	it("utilise le champ series plutôt que la techno quand il est défini", () => {
		const series = [
			doc({ id: "react/a", techno: "react", order: 1, series: "react-avance" }),
			doc({ id: "react/b", techno: "react", order: 1 }),
			doc({ id: "react/c", techno: "react", order: 2, series: "react-avance" }),
		];
		expect(seriesNeighbours(series, series[0]!).next?.id).toBe("react/c");
	});
});

describe("latestDocs", () => {
	it("trie par date de mise à jour décroissante et limite le nombre", () => {
		expect(latestDocs(docs, 2).map((entry) => entry.id)).toEqual(["react/jsx", "merise"]);
	});
});
