export interface Commit {
	hash: string;
	date: Date;
}

interface UpdatedAtSources {
	commits: Commit[];
	/** Commits de masse (migration, formatage) qui ne sont pas de vraies mises à jour. */
	ignoredRevisions: ReadonlySet<string>;
	updatedAt?: Date | undefined;
	createdAt: Date;
}

export function resolveUpdatedAt({ commits, ignoredRevisions, updatedAt, createdAt }: UpdatedAtSources): Date {
	const candidates = commits.filter((commit) => !ignoredRevisions.has(commit.hash)).map((commit) => commit.date);
	if (updatedAt) candidates.push(updatedAt);
	if (candidates.length === 0) return createdAt;
	return new Date(Math.max(...candidates.map((date) => date.getTime())));
}
