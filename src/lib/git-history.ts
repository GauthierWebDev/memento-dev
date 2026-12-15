import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { Commit } from "../domain/dates";
import { parseGitLog } from "../domain/git-log";

/**
 * Commit de migration du contenu depuis l'ancien site : l'historique utile commence après lui,
 * les dates antérieures sont reprises dans le frontmatter (updatedAt).
 * À mettre à jour si ce commit est réécrit (rebase) : un test vérifie qu'il existe et précède HEAD.
 */
export const CONTENT_HISTORY_START = "25f9109375c7527d20ea125d6086ea5532bbdf6b";

// Un seul appel à git pour tout le contenu : le coût ne dépend pas du nombre de docs.
// La CI doit cloner tout l'historique (fetch-depth: 0), sinon les dates se replient sur le frontmatter.
function readHistory(): Map<string, Commit[]> {
	try {
		return parseGitLog(
			execFileSync("git", ["log", "--format=@@%H %cI", "--name-only", `${CONTENT_HISTORY_START}..HEAD`, "--", "content"], { encoding: "utf-8", maxBuffer: 256 * 1024 * 1024 }),
		);
	} catch {
		return new Map();
	}
}

function readIgnoredRevisions(): Set<string> {
	try {
		const lines = readFileSync(".git-blame-ignore-revs", "utf-8").split("\n");
		return new Set(lines.map((line) => line.trim()).filter((line) => line && !line.startsWith("#")));
	} catch {
		return new Set();
	}
}

export const gitHistory = readHistory();
export const ignoredRevisions = readIgnoredRevisions();
