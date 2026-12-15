import { getCollection, type CollectionEntry } from "astro:content";
import { docDomains, type DocSummary, type Domain, type Techno } from "../domain/catalog";
import { resolveUpdatedAt } from "../domain/dates";
import { readingTimeInMinutes } from "../domain/text";
import { gitHistory, ignoredRevisions } from "./git-history";

export interface DocEntry extends DocSummary {
	url: string;
	/** Domaines résolus (doc ou techno), le premier étant le principal. */
	domainIds: string[];
	readingTime: number;
	sidebarLabel: string;
	createdAt: Date;
	tags: string[];
	filePath: string;
	entry: CollectionEntry<"docs">;
}

export interface CertificationEntry {
	id: string;
	url: string;
	title: string;
	description: string;
	kind: "certification" | "activity" | "competency";
	acronym?: string | undefined;
	fullName?: string | undefined;
	order: number;
	status: "published" | "in-progress";
	updatedAt: Date;
	readingTime: number;
	filePath: string;
	entry: CollectionEntry<"certifications">;
}

// Les brouillons restent visibles en développement pour la relecture.
const showDrafts = import.meta.env.DEV;

function updatedAtOf(filePath: string | undefined, data: { createdAt: Date; updatedAt?: Date | undefined }): Date {
	return resolveUpdatedAt({ commits: gitHistory.get(filePath ?? "") ?? [], ignoredRevisions, updatedAt: data.updatedAt, createdAt: data.createdAt });
}

async function loadCatalog() {
	const [domainEntries, technoEntries, docEntries, certificationEntries] = await Promise.all([
		getCollection("domains"),
		getCollection("technos"),
		getCollection("docs", (entry) => showDrafts || entry.data.status === "published"),
		getCollection("certifications"),
	]);

	const domains: Domain[] = domainEntries.map(({ id, data }) => ({ id, ...data })).sort((first, second) => first.order - second.order);
	const technos: Techno[] = technoEntries.map(({ id, data }) => ({ id, ...data, domains: data.domains.map((domain) => domain.id) }));

	const docs: DocEntry[] = docEntries.map((entry) => {
		const summary: DocSummary = {
			id: entry.id,
			title: entry.data.title,
			description: entry.data.description,
			techno: entry.data.techno.id,
			order: entry.data.order,
			series: entry.data.series,
			domains: entry.data.domains?.map((domain) => domain.id),
			updatedAt: updatedAtOf(entry.filePath, entry.data),
		};
		return {
			...summary,
			url: `/docs/${entry.id}`,
			domainIds: docDomains(summary, technos),
			readingTime: readingTimeInMinutes(entry.body ?? ""),
			sidebarLabel: entry.data.sidebarLabel ?? entry.data.title,
			createdAt: entry.data.createdAt,
			tags: entry.data.tags,
			filePath: entry.filePath ?? "",
			entry,
		};
	});

	const certifications: CertificationEntry[] = certificationEntries.map((entry) => ({
		id: entry.id,
		url: `/certifications/${entry.id}`,
		...entry.data,
		updatedAt: updatedAtOf(entry.filePath, entry.data),
		readingTime: readingTimeInMinutes(entry.body ?? ""),
		filePath: entry.filePath ?? "",
		entry,
	}))
		// Les titres s'affichent dans l'ordre de leur champ « order » (DWWM, CDA, CDUI), pas dans celui des dossiers.
		.sort((first, second) => first.order - second.order);

	return { domains, technos, docs, certifications };
}

let catalog: ReturnType<typeof loadCatalog> | undefined;

/** Catalogue calculé une seule fois par build. */
export function getCatalog() {
	catalog ??= loadCatalog();
	return catalog;
}

export function technoOf(technos: readonly Techno[], id: string): Techno {
	const techno = technos.find((candidate) => candidate.id === id);
	if (!techno) throw new Error(`Techno inconnue : ${id}`);
	return techno;
}

export function domainOf(domains: readonly Domain[], id: string): Domain {
	const domain = domains.find((candidate) => candidate.id === id);
	if (!domain) throw new Error(`Domaine inconnu : ${id}`);
	return domain;
}
