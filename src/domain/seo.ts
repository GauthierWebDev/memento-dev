const CONTENT_LICENSE = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const PUBLISHER = { "@type": "Organization", name: "Memento Dev", url: "https://memento-dev.fr" } as const;

type JsonLd = Record<string, unknown>;

/** URL publique et canonique : sans .html (build en fichiers) ni slash final. */
export function canonicalUrl(pathname: string, site: string): string {
	const path = pathname.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "").replace(/(.)\/$/, "$1") || "/";
	return new URL(path, site).href;
}

interface TechArticle {
	title: string;
	description: string;
	url: string;
	image: string;
	createdAt: Date;
	updatedAt: Date;
	/** Domaines de la doc : une doc multi-domaines est rattachée à chacun. */
	sections: string[];
	about: string;
	keywords: string[];
}

export function techArticleJsonLd(article: TechArticle): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "TechArticle",
		headline: article.title,
		description: article.description,
		url: article.url,
		mainEntityOfPage: article.url,
		image: article.image,
		datePublished: article.createdAt.toISOString(),
		dateModified: article.updatedAt.toISOString(),
		inLanguage: "fr-FR",
		articleSection: article.sections,
		about: { "@type": "Thing", name: article.about },
		keywords: article.keywords.join(", "),
		isAccessibleForFree: true,
		license: CONTENT_LICENSE,
		author: PUBLISHER,
		publisher: PUBLISHER,
	};
}

export function breadcrumbJsonLd(items: { label: string; url?: string | undefined }[]): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: item.label,
			...(item.url ? { item: item.url } : {}),
		})),
	};
}

/** JSON-LD sûr à injecter dans une balise script. */
export function serializeJsonLd(data: JsonLd): string {
	return JSON.stringify(data).replace(/</g, "\\u003c");
}
