export interface Domain {
	id: string;
	title: string;
	description: string;
	order: number;
}

export interface Techno {
	id: string;
	title: string;
	/** Le premier domaine est le domaine principal (fil d'Ariane, URL canonique). */
	domains: string[];
	color: string;
	status: "published" | "planned";
}

export interface DocSummary {
	id: string;
	title: string;
	description: string;
	techno: string;
	order: number;
	series?: string | undefined;
	domains?: string[] | undefined;
	updatedAt: Date;
}

export function docDomains(doc: DocSummary, technos: readonly Techno[]): string[] {
	return doc.domains ?? technos.find((techno) => techno.id === doc.techno)?.domains ?? [];
}

export function countDocsByDomain(docs: readonly DocSummary[], technos: readonly Techno[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const doc of docs) {
		for (const domain of docDomains(doc, technos)) counts.set(domain, (counts.get(domain) ?? 0) + 1);
	}
	return counts;
}

export function visibleDomains<T extends Domain>(domains: readonly T[], docs: readonly DocSummary[], technos: readonly Techno[]): T[] {
	const counts = countDocsByDomain(docs, technos);
	return domains.filter((domain) => counts.has(domain.id)).sort((first, second) => first.order - second.order);
}

export function seriesOf(doc: DocSummary): string {
	return doc.series ?? doc.techno;
}

export function seriesDocs<T extends DocSummary>(docs: readonly T[], series: string): T[] {
	return docs.filter((doc) => seriesOf(doc) === series).sort((first, second) => first.order - second.order);
}

export function seriesNeighbours<T extends DocSummary>(docs: readonly T[], current: T): { previous?: T | undefined; next?: T | undefined } {
	const series = seriesDocs(docs, seriesOf(current));
	const index = series.findIndex((doc) => doc.id === current.id);
	return { previous: series[index - 1], next: series[index + 1] };
}

export function latestDocs<T extends DocSummary>(docs: readonly T[], limit: number): T[] {
	return [...docs].sort((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime()).slice(0, limit);
}
