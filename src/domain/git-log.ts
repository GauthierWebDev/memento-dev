import type { Commit } from "./dates";

/** Lit la sortie de `git log --format=@@%H %cI --name-only` : fichier → commits, du plus récent au plus ancien. */
export function parseGitLog(output: string): Map<string, Commit[]> {
	const history = new Map<string, Commit[]>();
	let current: Commit | undefined;
	for (const line of output.split("\n")) {
		if (line.startsWith("@@")) {
			const [hash = "", date = ""] = line.slice(2).split(" ");
			current = { hash, date: new Date(date) };
		} else if (line.trim() && current) {
			history.set(line, [...(history.get(line) ?? []), current]);
		}
	}
	return history;
}
