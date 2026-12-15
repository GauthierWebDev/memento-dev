import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { Commit } from "../domain/dates";
import { parseGitLog } from "../domain/git-log";

// Un seul appel à git pour tout le contenu : le coût ne dépend pas du nombre de docs.
// La CI doit cloner tout l'historique (fetch-depth: 0), sinon les dates se replient sur le frontmatter.
function readHistory(): Map<string, Commit[]> {
	try {
		return parseGitLog(execFileSync("git", ["log", "--format=@@%H %cI", "--name-only", "--", "content"], { encoding: "utf-8", maxBuffer: 256 * 1024 * 1024 }));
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
