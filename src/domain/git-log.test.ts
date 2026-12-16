import { describe, expect, it } from "vitest";
import { parseGitLog } from "./git-log";

describe("parseGitLog", () => {
	it("associe chaque fichier à ses commits, du plus récent au plus ancien", () => {
		const output = [
			"@@abc 2026-12-20T10:00:00+01:00",
			"",
			"content/docs/react/hooks.mdx",
			"content/docs/react/jsx.mdx",
			"@@def 2026-12-15T09:00:00+01:00",
			"",
			"content/docs/react/hooks.mdx",
			"",
		].join("\n");
		const history = parseGitLog(output);
		expect(history.get("content/docs/react/hooks.mdx")).toEqual([
			{ hash: "abc", date: new Date("2026-12-20T10:00:00+01:00") },
			{ hash: "def", date: new Date("2026-12-15T09:00:00+01:00") },
		]);
		expect(history.get("content/docs/react/jsx.mdx")).toHaveLength(1);
	});

	it("renvoie une table vide pour une sortie vide", () => {
		expect(parseGitLog("").size).toBe(0);
	});
});
