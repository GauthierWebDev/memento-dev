import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runScript, type StatementOutcome } from "../application/run-script.ts";
import { parseQueryRequest, type Limits } from "../domain/query-policy.ts";
import { TEST_ENGINES } from "../test/engines-setup.ts";
import { createPostgresqlEngine, type PostgresqlHandle } from "./postgresql-engine.ts";

const limits: Limits = { maxScriptBytes: 20_000, maxStatements: 50, maxRows: 100, maxResultBytes: 1_000_000, statementTimeoutMs: 1000 };
const engine = createPostgresqlEngine({ ...TEST_ENGINES.postgresql, limits });
let first: PostgresqlHandle;
let second: PostgresqlHandle;

async function run(handle: PostgresqlHandle, script: string): Promise<StatementOutcome[]> {
	const parsed = parseQueryRequest({ dialect: "postgresql", script }, limits);
	if (!parsed.ok) throw new Error(parsed.error);
	const connection = await engine.connect(handle);
	try {
		return await runScript(connection, parsed.request.statements, { limits, cancelGraceMs: 2000 });
	} finally {
		await connection.close();
	}
}

async function connectAs(handle: PostgresqlHandle, database: string) {
	const client = new pg.Client({ host: TEST_ENGINES.postgresql.host, port: TEST_ENGINES.postgresql.port, user: handle.role, password: handle.password, database });
	await client.connect();
	return client;
}

beforeAll(async () => {
	await engine.prepare();
	first = await engine.createSandbox();
	second = await engine.createSandbox();
});

afterAll(async () => {
	await engine.dropSandbox(first);
	await engine.dropSandbox(second);
	await engine.close();
});

describe("moteur PostgreSQL", () => {
	it("crée un bac à sable avec la base de la banque", async () => {
		const [outcome] = await run(
			first,
			"SELECT (SELECT COUNT(*) FROM branch) AS branches, (SELECT COUNT(*) FROM customer) AS customers, (SELECT COUNT(*) FROM account) AS accounts",
		);
		expect(outcome).toMatchObject({ status: "rows", columns: ["branches", "customers", "accounts"], rows: [["5", "24", "34"]] });
	});

	it("rend les dates telles quelles, sans décalage de fuseau", async () => {
		const [outcome] = await run(first, "SELECT DATE '2026-01-15' AS day, NUMERIC '12.50' AS amount");
		expect(outcome).toMatchObject({ rows: [["2026-01-15", "12.50"]] });
	});

	it("garde les colonnes de même nom", async () => {
		const [outcome] = await run(first, "SELECT 1 AS n, 2 AS n");
		expect(outcome).toMatchObject({ columns: ["n", "n"], rows: [[1, 2]] });
	});

	it("rend le nombre de lignes touchées par une commande", async () => {
		const outcomes = await run(first, "INSERT INTO branch (name, address) VALUES ('Agence test', '1 rue du Test'); DELETE FROM branch WHERE name = 'Agence test'");
		expect(outcomes).toMatchObject([
			{ status: "done", command: "INSERT", affectedRows: 1 },
			{ status: "done", command: "DELETE", affectedRows: 1 },
		]);
	});

	it("reprend les identifiants après ceux du jeu de données", async () => {
		// Bac à sable encore intact : aucun identifiant n'a été consommé par les tests précédents.
		const [outcome] = await run(second, "INSERT INTO branch (name, address) VALUES ('Agence auto', '2 rue du Test') RETURNING id_branch");
		expect(outcome).toMatchObject({ status: "rows", rows: [[6]] });
	});

	it("valide chaque requête séparément : une erreur n'annule pas les précédentes", async () => {
		const outcomes = await run(first, "INSERT INTO branch (name, address) VALUES ('Agence gardée', 'x'); INSERT INTO branch (name) VALUES ('incomplète'); SELECT 1");
		expect(outcomes.map((outcome) => outcome.status)).toEqual(["done", "error", "skipped"]);
		const [count] = await run(first, "SELECT COUNT(*) FROM branch WHERE name = 'Agence gardée'");
		expect(count).toMatchObject({ rows: [["1"]] });
	});

	it("respecte BEGIN et ROLLBACK dans un même script", async () => {
		await run(first, "BEGIN; DELETE FROM customer_holds_account; ROLLBACK");
		const [count] = await run(first, "SELECT COUNT(*) FROM customer_holds_account");
		expect(count).toMatchObject({ rows: [["36"]] });
	});

	it("isole les bacs à sable : une session ne voit pas les changements d'une autre", async () => {
		await run(first, "DELETE FROM customer_holds_account WHERE customer_id = 1");
		const [count] = await run(second, "SELECT COUNT(*) FROM customer_holds_account WHERE customer_id = 1");
		expect(count).toMatchObject({ rows: [["1"]] });
	});

	describe("attaques", () => {
		it("interrompt une requête trop longue même si le visiteur lève le délai de sa session", async () => {
			const startedAt = Date.now();
			const outcomes = await run(first, "SET statement_timeout = 0; SELECT pg_sleep(60)");
			expect(outcomes.map((outcome) => outcome.status)).toEqual(["done", "timeout"]);
			expect(Date.now() - startedAt).toBeLessThan(5000);
		});

		it("plafonne un résultat énorme pendant la lecture, sans tout charger", async () => {
			const startedAt = Date.now();
			const [outcome] = await run(first, "SELECT generate_series(1, 1000000000)");
			expect(outcome).toMatchObject({ status: "rows", truncated: true });
			expect(outcome?.status === "rows" && outcome.rows).toHaveLength(100);
			expect(Date.now() - startedAt).toBeLessThan(2000);
		});

		it("refuse une valeur géante sans faire tomber le serveur", async () => {
			const [outcome] = await run(first, "SELECT repeat('x', 300000000)");
			expect(outcome).toMatchObject({ status: "error", message: expect.stringMatching(/out of memory/) });
			// Une autre session n'a pas été coupée : le serveur ne s'est pas réinitialisé.
			const [other] = await run(second, "SELECT 1");
			expect(other).toMatchObject({ status: "rows" });
		});

		it("coupe un résultat trop volumineux avant de le charger dans l'API", async () => {
			const rssBefore = process.memoryUsage().rss;
			const startedAt = Date.now();
			const [outcome] = await run(first, "SELECT repeat('x', 40000000)");
			expect(outcome).toMatchObject({ status: "error", message: expect.stringMatching(/trop volumineux/) });
			expect(Date.now() - startedAt).toBeLessThan(3000);
			expect(process.memoryUsage().rss - rssBefore).toBeLessThan(30 * 1024 * 1024);
		});

		it("garde le bac à sable utilisable après une ligne géante", async () => {
			await run(first, "SELECT repeat('x', 300000000)");
			const [outcome] = await run(first, "SELECT COUNT(*) FROM branch");
			expect(outcome).toMatchObject({ status: "rows" });
		});

		it.each([
			["lancer un programme", "COPY (SELECT 1) TO PROGRAM 'id'"],
			["lire un fichier du serveur", "SELECT pg_read_file('/etc/passwd')"],
			["écrire un fichier du serveur", "COPY branch TO '/tmp/branch.csv'"],
			["installer une extension non fiable", "CREATE EXTENSION dblink"],
			["créer un rôle", "CREATE ROLE intrus LOGIN"],
			["prendre le rôle d'administration", "SET ROLE postgres"],
			["modifier la configuration du serveur", "ALTER SYSTEM SET max_connections = 1000"],
			["lever la limite des fichiers temporaires", "SET temp_file_limit = -1"],
		])("refuse de %s", async (_label, script) => {
			const [outcome] = await run(first, script);
			expect(outcome).toMatchObject({ status: "error" });
		});

		it("refuse de supprimer la base d'une autre session", async () => {
			const [outcome] = await run(first, `DROP DATABASE ${second.database}`);
			expect(outcome).toMatchObject({ status: "error" });
		});

		it("refuse qu'une session se connecte à la base d'une autre, au modèle ou à la base d'administration", async () => {
			for (const database of [second.database, "bank_template", "postgres"]) {
				await expect(connectAs(first, database)).rejects.toThrow(/permission denied/);
			}
		});

		it("refuse les identifiants d'une session supprimée", async () => {
			const doomed = await engine.createSandbox();
			await engine.dropSandbox(doomed);
			await expect(connectAs(doomed, doomed.database)).rejects.toThrow();
		});
	});

	it("se sait prêt après la préparation, et plus prêt quand le serveur a perdu la base modèle", async () => {
		expect(await engine.isPrepared()).toBe(true);
		const admin = new pg.Client({ host: TEST_ENGINES.postgresql.host, port: TEST_ENGINES.postgresql.port, user: TEST_ENGINES.postgresql.adminUser, password: TEST_ENGINES.postgresql.adminPassword, database: "postgres" });
		await admin.connect();
		try {
			await admin.query("DROP DATABASE bank_template WITH (FORCE)");
		} finally {
			await admin.end();
		}
		expect(await engine.isPrepared()).toBe(false);
		await engine.prepare();
		expect(await engine.isPrepared()).toBe(true);
	});

	it("supprime au démarrage les bacs à sable laissés par une exécution précédente", async () => {
		const leftover = await engine.createSandbox();
		await engine.prepare();
		await expect(connectAs(leftover, leftover.database)).rejects.toThrow();
		first = await engine.createSandbox();
		second = await engine.createSandbox();
	});
});
