import { describe, expect, it } from "vitest";
import { resolveUpdatedAt } from "./dates";

const createdAt = new Date("2025-01-10");

describe("resolveUpdatedAt", () => {
	it("prend le commit le plus récent qui n'est pas ignoré", () => {
		const commits = [
			{ hash: "migration", date: new Date("2026-12-15") },
			{ hash: "fix", date: new Date("2026-12-20") },
		];
		expect(resolveUpdatedAt({ commits, ignoredRevisions: new Set(["migration"]), createdAt })).toEqual(new Date("2026-12-20"));
	});

	it("se replie sur la date updatedAt du frontmatter si tous les commits sont ignorés", () => {
		const commits = [{ hash: "migration", date: new Date("2026-12-15") }];
		const updatedAt = new Date("2025-04-21");
		expect(resolveUpdatedAt({ commits, ignoredRevisions: new Set(["migration"]), updatedAt, createdAt })).toEqual(updatedAt);
	});

	it("garde la date la plus récente entre le frontmatter et les commits", () => {
		const commits = [{ hash: "old", date: new Date("2025-02-01") }];
		const updatedAt = new Date("2025-04-21");
		expect(resolveUpdatedAt({ commits, ignoredRevisions: new Set(), updatedAt, createdAt })).toEqual(updatedAt);
	});

	it("se replie sur la date de création sans commit ni frontmatter", () => {
		expect(resolveUpdatedAt({ commits: [], ignoredRevisions: new Set(), createdAt })).toEqual(createdAt);
	});
});
