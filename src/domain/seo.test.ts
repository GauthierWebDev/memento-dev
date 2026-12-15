import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, canonicalUrl, serializeJsonLd, techArticleJsonLd } from "./seo";

const site = "https://memento-dev.fr";

describe("canonicalUrl", () => {
	it("retire l'extension .html et le slash final", () => {
		expect(canonicalUrl("/docs/react/hooks.html", site)).toBe("https://memento-dev.fr/docs/react/hooks");
		expect(canonicalUrl("/docs/react/", site)).toBe("https://memento-dev.fr/docs/react");
	});

	it("garde la racine avec son slash", () => {
		expect(canonicalUrl("/", site)).toBe("https://memento-dev.fr/");
		expect(canonicalUrl("/index.html", site)).toBe("https://memento-dev.fr/");
	});
});

describe("techArticleJsonLd", () => {
	const article = techArticleJsonLd({
		title: "Le MCD",
		description: "Comprendre le MCD",
		url: "https://memento-dev.fr/docs/merise/mcd",
		image: "https://memento-dev.fr/opengraph/merise.png",
		createdAt: new Date("2025-04-10T00:00:00Z"),
		updatedAt: new Date("2025-04-21T00:00:00Z"),
		sections: ["Base de données", "Conception"],
		about: "Merise",
		keywords: ["Merise", "MCD"],
	});

	it("décrit un TechArticle en français avec ses dates", () => {
		expect(article).toMatchObject({
			"@context": "https://schema.org",
			"@type": "TechArticle",
			headline: "Le MCD",
			inLanguage: "fr-FR",
			datePublished: "2025-04-10T00:00:00.000Z",
			dateModified: "2025-04-21T00:00:00.000Z",
			mainEntityOfPage: "https://memento-dev.fr/docs/merise/mcd",
		});
	});

	it("rattache l'article à tous ses domaines", () => {
		expect(article["articleSection"]).toEqual(["Base de données", "Conception"]);
		expect(article["about"]).toEqual({ "@type": "Thing", name: "Merise" });
	});

	it("indique la licence du contenu", () => {
		expect(article["license"]).toBe("https://creativecommons.org/licenses/by-nc-sa/4.0/");
	});
});

describe("breadcrumbJsonLd", () => {
	it("numérote les éléments et n'ajoute une URL qu'aux éléments liés", () => {
		expect(breadcrumbJsonLd([{ label: "Accueil", url: "https://memento-dev.fr/" }, { label: "Le MCD" }])).toEqual({
			"@context": "https://schema.org",
			"@type": "BreadcrumbList",
			itemListElement: [
				{ "@type": "ListItem", position: 1, name: "Accueil", item: "https://memento-dev.fr/" },
				{ "@type": "ListItem", position: 2, name: "Le MCD" },
			],
		});
	});
});

describe("serializeJsonLd", () => {
	it("échappe les chevrons pour ne pas fermer la balise script", () => {
		expect(serializeJsonLd({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
	});
});
