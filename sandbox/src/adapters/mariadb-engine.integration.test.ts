import mariadb from "mariadb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runScript, type StatementOutcome } from "../application/run-script.ts";
import { parseQueryRequest, type Limits } from "../domain/query-policy.ts";
import { TEST_ENGINES } from "../test/engines-setup.ts";
import { createMariadbEngine, type MariadbHandle } from "./mariadb-engine.ts";

const limits: Limits = { maxScriptBytes: 20_000, maxStatements: 50, maxRows: 100, maxResultBytes: 1_000_000, statementTimeoutMs: 1000 };
const engine = createMariadbEngine({ ...TEST_ENGINES.mariadb, limits });
let first: MariadbHandle;
let second: MariadbHandle;

async function run(handle: MariadbHandle, script: string): Promise<StatementOutcome[]> {
	const parsed = parseQueryRequest({ dialect: "mariadb", script }, limits);
	if (!parsed.ok) throw new Error(parsed.error);
	const connection = await engine.connect(handle);
	try {
		return await runScript(connection, parsed.request.statements, { limits, cancelGraceMs: 2000 });
	} finally {
		await connection.close();
	}
}

async function connectAs(handle: MariadbHandle, database: string) {
	const connection = await mariadb.createConnection({ host: TEST_ENGINES.mariadb.host, port: TEST_ENGINES.mariadb.port, user: handle.user, password: handle.password, database });
	await connection.end();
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

describe("moteur MariaDB", () => {
	it("crée un bac à sable avec la base de la banque, mêmes données que PostgreSQL", async () => {
		const [outcome] = await run(
			first,
			"SELECT (SELECT COUNT(*) FROM branch) AS branches, (SELECT COUNT(*) FROM customer) AS customers, (SELECT COUNT(*) FROM account) AS accounts",
		);
		expect(outcome).toMatchObject({ status: "rows", columns: ["branches", "customers", "accounts"], rows: [["5", "24", "34"]] });
	});

	it("rend les dates et les décimaux tels quels", async () => {
		const [outcome] = await run(first, "SELECT DATE '2026-01-15' AS day, CAST(12.5 AS DECIMAL(12,2)) AS amount");
		expect(outcome).toMatchObject({ rows: [["2026-01-15", "12.50"]] });
	});

	it("garde les colonnes de même nom", async () => {
		const [outcome] = await run(first, "SELECT 1 AS n, 2 AS n");
		expect(outcome).toMatchObject({ columns: ["n", "n"], rows: [[1, 2]] });
	});

	it("rend le nombre de lignes touchées par une commande", async () => {
		const outcomes = await run(first, "INSERT INTO branch (name, address) VALUES ('Agence test', '1 rue du Test'); DELETE FROM branch WHERE name = 'Agence test'");
		expect(outcomes).toMatchObject([
			{ status: "done", affectedRows: 1 },
			{ status: "done", affectedRows: 1 },
		]);
	});

	it("reprend les identifiants après ceux du jeu de données", async () => {
		const outcomes = await run(second, "INSERT INTO branch (name, address) VALUES ('Agence auto', '2 rue du Test'); SELECT LAST_INSERT_ID()");
		expect(outcomes[1]).toMatchObject({ status: "rows", rows: [["6"]] });
	});

	it("valide chaque requête séparément : une erreur n'annule pas les précédentes", async () => {
		const outcomes = await run(first, "INSERT INTO branch (name, address) VALUES ('Agence gardée', 'x'); INSERT INTO branch (name) VALUES ('incomplète'); SELECT 1");
		expect(outcomes.map((outcome) => outcome.status)).toEqual(["done", "error", "skipped"]);
		const [count] = await run(first, "SELECT COUNT(*) FROM branch WHERE name = 'Agence gardée'");
		expect(count).toMatchObject({ rows: [["1"]] });
	});

	it("respecte START TRANSACTION et ROLLBACK dans un même script", async () => {
		await run(first, "START TRANSACTION; DELETE FROM customer_holds_account; ROLLBACK");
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
			const outcomes = await run(first, "SET SESSION max_statement_time = 0; SELECT SLEEP(60)");
			expect(outcomes.map((outcome) => outcome.status)).toEqual(["done", "timeout"]);
			expect(Date.now() - startedAt).toBeLessThan(5000);
		});

		it("plafonne un résultat énorme pendant la lecture, sans tout charger", async () => {
			const startedAt = Date.now();
			const [outcome] = await run(first, "SELECT seq FROM seq_1_to_1000000000");
			expect(outcome).toMatchObject({ status: "rows", truncated: true });
			expect(outcome?.status === "rows" && outcome.rows).toHaveLength(100);
			expect(Date.now() - startedAt).toBeLessThan(2000);
		});

		it("reste utilisable après une lecture plafonnée", async () => {
			const outcomes = await run(first, "SELECT seq FROM seq_1_to_1000000; SELECT 42");
			expect(outcomes[1]).toMatchObject({ status: "rows", rows: [[42]] });
		});

		it("refuse de produire une ligne géante", async () => {
			const [outcome] = await run(first, "SELECT REPEAT('x', 300000000) AS huge");
			// Au-delà de max_allowed_packet, MariaDB rend NULL au lieu de la valeur.
			expect(outcome).toMatchObject({ status: "rows", rows: [[null]] });
		});

		it("ne lit pas les fichiers du serveur", async () => {
			const [outcome] = await run(first, "SELECT LOAD_FILE('/etc/passwd')");
			expect(outcome).toMatchObject({ status: "rows", rows: [[null]] });
		});

		it.each([
			["écrire un fichier du serveur", "SELECT 1 INTO OUTFILE '/tmp/sortie.txt'"],
			["charger un fichier du serveur", "LOAD DATA INFILE '/etc/passwd' INTO TABLE branch"],
			["charger un fichier du client", "LOAD DATA LOCAL INFILE '/etc/passwd' INTO TABLE branch"],
			["créer un utilisateur", "CREATE USER 'intrus'@'%'"],
			["s'accorder des droits", "GRANT ALL ON *.* TO CURRENT_USER"],
			["modifier la configuration du serveur", "SET GLOBAL max_connections = 1000"],
			["lire les comptes du serveur", "SELECT * FROM mysql.user"],
			["changer de base", `USE mysql`],
		])("refuse de %s", async (_label, script) => {
			const [outcome] = await run(first, script);
			expect(outcome).toMatchObject({ status: "error" });
		});

		it("refuse de lire ou de supprimer la base d'une autre session", async () => {
			for (const script of [`SELECT * FROM ${second.database}.branch`, `DROP DATABASE ${second.database}`]) {
				const [outcome] = await run(first, script);
				expect(outcome).toMatchObject({ status: "error" });
			}
		});

		it("refuse qu'une session se connecte à la base d'une autre", async () => {
			await expect(connectAs(first, second.database)).rejects.toThrow(/Access denied/);
		});

		it("refuse les identifiants d'une session supprimée", async () => {
			const doomed = await engine.createSandbox();
			await engine.dropSandbox(doomed);
			await expect(connectAs(doomed, doomed.database)).rejects.toThrow();
		});
	});

	it("se sait prêt après la préparation, et plus prêt quand le serveur a perdu ses données", async () => {
		expect(await engine.isPrepared()).toBe(true);
		const admin = await mariadb.createConnection({ host: TEST_ENGINES.mariadb.host, port: TEST_ENGINES.mariadb.port, user: TEST_ENGINES.mariadb.adminUser, password: TEST_ENGINES.mariadb.adminPassword });
		try {
			await admin.query("DROP DATABASE sandbox_prepared");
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
