/** Pagefind indexe les fichiers générés (/docs/react/hooks.html) : on revient aux URL publiques. */
export function cleanResultUrl(url: string): string {
	const [path = "", hash] = url.split("#");
	const cleaned = path.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "") || "/";
	return hash ? `${cleaned}#${hash}` : cleaned;
}

const UNGROUPED_LABEL = "Autres pages";

export function groupByTechno<T extends { techno?: string | undefined }>(results: readonly T[]): { label: string; items: T[] }[] {
	const groups = new Map<string, T[]>();
	for (const result of results) {
		const label = result.techno ?? UNGROUPED_LABEL;
		groups.set(label, [...(groups.get(label) ?? []), result]);
	}
	const ungrouped = groups.get(UNGROUPED_LABEL);
	groups.delete(UNGROUPED_LABEL);
	return [...groups, ...(ungrouped ? [[UNGROUPED_LABEL, ungrouped] as const] : [])].map(([label, items]) => ({ label, items }));
}
