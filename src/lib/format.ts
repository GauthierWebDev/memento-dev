const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function formatDate(date: Date): string {
	return dateFormatter.format(date);
}

export function isoDay(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
	return `${count} ${count > 1 ? plural : singular}`;
}
