import { describe, expect, it } from "vitest";
import { createRowCollector, parseQueryRequest, toDisplayValue, type Limits } from "./query-policy.ts";

const limits: Limits = { maxScriptBytes: 100, maxStatements: 3, maxRows: 2, maxResultBytes: 40, statementTimeoutMs: 1000 };

describe("parseQueryRequest", () => {
	it("accepte un dialecte connu et un script, découpé en requêtes", () => {
		expect(parseQueryRequest({ dialect: "postgresql", script: "SELECT 1; SELECT 2" }, limits)).toEqual({
			ok: true,
			request: { dialect: "postgresql", statements: ["SELECT 1", "SELECT 2"] },
		});
	});

	it.each([
		["un corps qui n'est pas un objet", "SELECT 1"],
		["un dialecte inconnu", { dialect: "oracle", script: "SELECT 1" }],
		["un script absent", { dialect: "mariadb" }],
		["un script qui n'est pas du texte", { dialect: "mariadb", script: 42 }],
	])("refuse %s", (_label, body) => {
		expect(parseQueryRequest(body, limits)).toMatchObject({ ok: false });
	});

	it("refuse un script sans aucune requête", () => {
		expect(parseQueryRequest({ dialect: "mariadb", script: " -- rien\n;" }, limits)).toEqual({ ok: false, error: "Le script ne contient aucune requête." });
	});

	it("mesure la taille du script en octets, pas en caractères", () => {
		const script = `SELECT '${"é".repeat(46)}'`;
		expect(script.length).toBeLessThanOrEqual(limits.maxScriptBytes);
		expect(parseQueryRequest({ dialect: "mariadb", script }, limits)).toEqual({ ok: false, error: "Le script dépasse 100 octets." });
	});

	it("refuse un script avec trop de requêtes", () => {
		expect(parseQueryRequest({ dialect: "mariadb", script: "SELECT 1; SELECT 2; SELECT 3; SELECT 4" }, limits)).toEqual({
			ok: false,
			error: "Le script contient plus de 3 requêtes.",
		});
	});
});

describe("createRowCollector", () => {
	it("garde les lignes jusqu'au plafond puis signale la troncature", () => {
		const collector = createRowCollector(limits);
		expect(collector.accept([1])).toBe(true);
		expect(collector.accept([2])).toBe(true);
		expect(collector.accept([3])).toBe(false);
		expect(collector.rows).toEqual([[1], [2]]);
		expect(collector.truncated).toBe(true);
	});

	it("s'arrête aussi quand le volume dépasse le plafond en octets", () => {
		const collector = createRowCollector({ ...limits, maxRows: 100 });
		expect(collector.accept(["x".repeat(30)])).toBe(true);
		expect(collector.accept(["y".repeat(30)])).toBe(false);
		expect(collector.rows).toHaveLength(1);
		expect(collector.truncated).toBe(true);
	});

	it("n'est pas tronqué quand tout tient dans les plafonds", () => {
		const collector = createRowCollector(limits);
		collector.accept([1]);
		expect(collector.truncated).toBe(false);
	});
});

describe("toDisplayValue", () => {
	it.each([
		[null, null],
		["texte", "texte"],
		[42, 42],
		[true, true],
		[12345678901234567890n, "12345678901234567890"],
		[new Date("2026-01-15T00:00:00.000Z"), "2026-01-15T00:00:00.000Z"],
		[Buffer.from([0xde, 0xad]), "\\xdead"],
		[{ a: 1 }, '{"a":1}'],
	])("convertit %o en %o", (value, expected) => {
		expect(toDisplayValue(value)).toEqual(expected);
	});
});
