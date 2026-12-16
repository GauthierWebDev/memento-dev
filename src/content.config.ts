import { defineCollection, reference } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

// « react/index.mdx » devient « react » : l'introduction d'une techno vit à /docs/react.
const idFromPath = ({ entry }: { entry: string }) => entry.replace(/\.mdx$/, "").replace(/(^|\/)index$/, "");

const publication = {
	tags: z.array(z.string()).default([]),
	createdAt: z.coerce.date(),
	/** Date de repli quand l'historique git ne suffit pas (ex. contenu migré). */
	updatedAt: z.coerce.date().optional(),
};

const domains = defineCollection({
	loader: file("./content/domains.yaml"),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		order: z.number().int(),
	}),
});

const technos = defineCollection({
	loader: file("./content/technos.yaml"),
	schema: z.object({
		title: z.string(),
		/** Le premier domaine est le domaine principal. */
		domains: z.array(reference("domains")).nonempty(),
		color: z.string().regex(/^#[0-9a-f]{6}$/i),
		status: z.enum(["published", "planned"]),
	}),
});

const docs = defineCollection({
	loader: glob({ base: "./content/docs", pattern: "**/*.mdx", generateId: idFromPath }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		techno: reference("technos"),
		order: z.number().int().positive(),
		/** Libellé court pour la sidebar, le titre complet sinon. */
		sidebarLabel: z.string().optional(),
		series: z.string().optional(),
		/** Redéfinit les domaines hérités de la techno. */
		domains: z.array(reference("domains")).nonempty().optional(),
		status: z.enum(["draft", "published"]).default("published"),
		...publication,
	}),
});

const certifications = defineCollection({
	loader: glob({ base: "./content/certifications", pattern: "**/*.mdx", generateId: idFromPath }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		kind: z.enum(["certification", "activity", "competency"]),
		/** Sigle et nom complet, pour les titres (DWWM, Développeur Web et Web Mobile). */
		acronym: z.string().optional(),
		fullName: z.string().optional(),
		order: z.number().int().nonnegative(),
		status: z.enum(["published", "in-progress"]).default("published"),
		...publication,
	}),
});

const community = defineCollection({
	loader: file("./content/community.yaml"),
	schema: z.object({
		name: z.string(),
		url: z.url(),
		kind: z.enum(["influencer", "school"]),
		/** Pour les influenceurs : coup de coeur ou créateur inspirant. */
		group: z.enum(["favorite", "inspiring"]).optional(),
	}),
});

const pages = defineCollection({
	loader: glob({ base: "./content/pages", pattern: "**/*.mdx", generateId: idFromPath }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
	}),
});

export const collections = { domains, technos, docs, certifications, community, pages };
