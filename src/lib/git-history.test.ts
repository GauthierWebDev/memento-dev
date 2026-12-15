import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CONTENT_HISTORY_START, gitHistory, ignoredRevisions } from "./git-history";

describe("historique git du contenu", () => {
	it("chaque commit ignoré existe encore (sinon le fichier n'a plus d'effet après un rebase)", () => {
		expect(ignoredRevisions.size).toBeGreaterThan(0);
		for (const revision of ignoredRevisions) {
			expect(() => execFileSync("git", ["cat-file", "-e", `${revision}^{commit}`]), revision).not.toThrow();
		}
	});

	it("le commit de départ de l'historique existe et précède HEAD", () => {
		expect(() => execFileSync("git", ["merge-base", "--is-ancestor", CONTENT_HISTORY_START, "HEAD"])).not.toThrow();
	});

	it("ignore l'historique antérieur à la migration", () => {
		const commits = [...gitHistory.values()].flat();
		expect(commits.some((commit) => commit.hash === CONTENT_HISTORY_START)).toBe(false);
	});
});
