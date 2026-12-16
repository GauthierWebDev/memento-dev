import { describe, expect, it } from "vitest";
import { splitStatements } from "./split-statements.ts";

describe("splitStatements", () => {
	it("sépare les requêtes sur les points-virgules et retire les blancs autour", () => {
		expect(splitStatements("SELECT 1;\n  SELECT 2 ;", "postgresql")).toEqual(["SELECT 1", "SELECT 2"]);
	});

	it("garde la dernière requête sans point-virgule final", () => {
		expect(splitStatements("SELECT 1; SELECT 2", "mariadb")).toEqual(["SELECT 1", "SELECT 2"]);
	});

	it("ignore les requêtes vides et celles qui ne contiennent qu'un commentaire", () => {
		expect(splitStatements(";; -- rien\n/* toujours rien */;\nSELECT 1;", "postgresql")).toEqual(["SELECT 1"]);
	});

	it("ne coupe pas dans une chaîne, y compris avec une apostrophe doublée", () => {
		expect(splitStatements("SELECT 'a;b'; SELECT 'l''agence; nord'", "postgresql")).toEqual([
			"SELECT 'a;b'",
			"SELECT 'l''agence; nord'",
		]);
	});

	it("ne coupe pas dans un identifiant entre guillemets", () => {
		expect(splitStatements('SELECT "a;b" FROM t; SELECT 1', "postgresql")).toEqual(['SELECT "a;b" FROM t', "SELECT 1"]);
	});

	it("ne coupe pas dans les commentaires de ligne ou de bloc", () => {
		expect(splitStatements("SELECT 1 -- fin; pas une requête\n; SELECT /* ; */ 2", "postgresql")).toEqual([
			"SELECT 1 -- fin; pas une requête",
			"SELECT /* ; */ 2",
		]);
	});

	describe("PostgreSQL", () => {
		it("gère les commentaires de bloc imbriqués", () => {
			expect(splitStatements("SELECT /* a /* b; */ c; */ 1; SELECT 2", "postgresql")).toEqual([
				"SELECT /* a /* b; */ c; */ 1",
				"SELECT 2",
			]);
		});

		it("ne coupe pas dans un bloc entre dollars, avec ou sans étiquette", () => {
			const script = "DO $$ BEGIN PERFORM 1; END $$; SELECT $tag$x; y$tag$; SELECT 3";
			expect(splitStatements(script, "postgresql")).toEqual([
				"DO $$ BEGIN PERFORM 1; END $$",
				"SELECT $tag$x; y$tag$",
				"SELECT 3",
			]);
		});

		it("ne confond pas un paramètre $1 avec un bloc entre dollars", () => {
			expect(splitStatements("SELECT $1; SELECT 2", "postgresql")).toEqual(["SELECT $1", "SELECT 2"]);
		});

		it("gère l'échappement par antislash des chaînes E'…'", () => {
			expect(splitStatements("SELECT E'it\\'s; ok'; SELECT 2", "postgresql")).toEqual(["SELECT E'it\\'s; ok'", "SELECT 2"]);
		});

		it("traite l'antislash comme un caractère ordinaire dans une chaîne standard", () => {
			expect(splitStatements("SELECT 'C:\\'; SELECT 2", "postgresql")).toEqual(["SELECT 'C:\\'", "SELECT 2"]);
		});
	});

	describe("MariaDB", () => {
		it("gère l'échappement par antislash dans les chaînes", () => {
			expect(splitStatements("SELECT 'it\\'s; ok'; SELECT 2", "mariadb")).toEqual(["SELECT 'it\\'s; ok'", "SELECT 2"]);
		});

		it("ne coupe pas dans un identifiant entre accents graves", () => {
			expect(splitStatements("SELECT `a;b` FROM t; SELECT 1", "mariadb")).toEqual(["SELECT `a;b` FROM t", "SELECT 1"]);
		});

		it("reconnaît les commentaires # et « -- » suivi d'un blanc", () => {
			expect(splitStatements("SELECT 1 # a; b\n; SELECT 2 -- c; d\n", "mariadb")).toEqual([
				"SELECT 1 # a; b",
				"SELECT 2 -- c; d",
			]);
		});

		it("ne prend pas « --1 » pour un commentaire", () => {
			expect(splitStatements("SELECT 3--1; SELECT 2", "mariadb")).toEqual(["SELECT 3--1", "SELECT 2"]);
		});

		it("ne traite pas les dollars comme des délimiteurs", () => {
			expect(splitStatements("SELECT '$$'; SELECT $$; SELECT 3", "mariadb")).toEqual(["SELECT '$$'", "SELECT $$", "SELECT 3"]);
		});
	});

	it("garde une chaîne non fermée dans la dernière requête, pour laisser le moteur signaler l'erreur", () => {
		expect(splitStatements("SELECT 1; SELECT 'oops; SELECT 2", "postgresql")).toEqual(["SELECT 1", "SELECT 'oops; SELECT 2"]);
	});
});
