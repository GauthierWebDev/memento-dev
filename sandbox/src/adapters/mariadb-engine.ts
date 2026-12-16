import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import mariadb, { type Connection, type Pool } from "mariadb";
import type { ExecutedStatement, RowSink, SandboxConnection, SqlEngine } from "../application/ports.ts";
import type { Limits } from "../domain/query-policy.ts";

export type MariadbHandle = { database: string; user: string; password: string };

export type MariadbEngineOptions = { host: string; port: number; adminUser: string; adminPassword: string; limits: Limits };

const SANDBOX_PREFIX = "sbx_";
// Base vide créée à la préparation : si elle manque, le serveur a redémarré sur un stockage vierge.
const PREPARED_MARKER = "sandbox_prepared";
const SEEDS = ["schema.mariadb.sql", "data.sql"];
// Droits limités à la base de la session : ni FILE, ni PROCESS, ni GRANT, ni accès aux autres bases.
const SANDBOX_PRIVILEGES = [
	"SELECT", "INSERT", "UPDATE", "DELETE", "CREATE", "DROP", "ALTER", "INDEX", "REFERENCES",
	"CREATE VIEW", "SHOW VIEW", "CREATE TEMPORARY TABLES", "LOCK TABLES",
	"CREATE ROUTINE", "ALTER ROUTINE", "EXECUTE", "TRIGGER",
].join(", ");

const quoteIdentifier = (name: string) => `\`${name.replaceAll("`", "``")}\``;

/**
 * Un bac à sable = une base chargée avec la banque et un utilisateur qui n'a de droits que sur elle.
 * Les délais et l'annulation sont imposés par l'API (KILL depuis l'administration), car un visiteur
 * peut lever max_statement_time pour sa propre session.
 */
export function createMariadbEngine(options: MariadbEngineOptions): SqlEngine<MariadbHandle> {
	const connectionBase = { host: options.host, port: options.port };
	const admin = mariadb.createPool({ ...connectionBase, user: options.adminUser, password: options.adminPassword, connectionLimit: 4 });
	// Un redémarrage du serveur coupe les connexions au repos : le pool les remplace, l'API ne doit pas tomber.
	admin.on("error", () => {});
	let seedScript = "";

	const dropSandbox = async ({ database, user }: MariadbHandle) => {
		await admin.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(database)}`);
		await admin.query("DROP USER IF EXISTS ?@'%'", [user]);
	};

	return {
		dialect: "mariadb",

		async prepare() {
			const parts = await Promise.all(SEEDS.map((seed) => readFile(new URL(`../../seeds/${seed}`, import.meta.url), "utf-8")));
			seedScript = parts.join("\n");
			const databases: { name: string }[] = await admin.query("SELECT SCHEMA_NAME AS name FROM information_schema.SCHEMATA WHERE SCHEMA_NAME LIKE ?", [`${SANDBOX_PREFIX}%`]);
			for (const { name } of databases) await admin.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)}`);
			const users: { name: string }[] = await admin.query("SELECT User AS name FROM mysql.user WHERE User LIKE ?", [`${SANDBOX_PREFIX}%`]);
			for (const { name } of users) await admin.query("DROP USER IF EXISTS ?@'%'", [name]);
			await admin.query(`CREATE DATABASE IF NOT EXISTS ${PREPARED_MARKER}`);
		},

		async isPrepared() {
			const markers: unknown[] = await admin.query("SELECT 1 FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?", [PREPARED_MARKER]);
			return markers.length === 1;
		},

		async createSandbox() {
			const name = `${SANDBOX_PREFIX}${randomBytes(12).toString("hex")}`;
			const handle: MariadbHandle = { database: name, user: name, password: randomBytes(24).toString("hex") };
			const database = quoteIdentifier(name);
			try {
				await admin.query(`CREATE DATABASE ${database}`);
				// Défense en profondeur : le vrai délai est imposé par l'API.
				const statementSeconds = Math.ceil((options.limits.statementTimeoutMs * 2) / 1000);
				await admin.query(`CREATE USER ?@'%' IDENTIFIED BY ? WITH MAX_USER_CONNECTIONS 3 MAX_STATEMENT_TIME ${statementSeconds}`, [name, handle.password]);
				await admin.query(`GRANT ${SANDBOX_PRIVILEGES} ON ${database}.* TO ?@'%'`, [name]);
				const loader = await mariadb.createConnection({ ...connectionBase, user: options.adminUser, password: options.adminPassword, database: name, multipleStatements: true });
				try {
					await loader.query(seedScript);
				} finally {
					await loader.end();
				}
				return handle;
			} catch (error) {
				await dropSandbox(handle).catch(() => {});
				throw error;
			}
		},

		async connect(handle) {
			const connection = await mariadb.createConnection({
				...connectionBase,
				user: handle.user,
				password: handle.password,
				database: handle.database,
				rowsAsArray: true,
				// Dates, décimaux et BIGINT rendus tels que MariaDB les écrit (comme pour PostgreSQL).
				dateStrings: true,
				decimalAsNumber: false,
				bigIntAsNumber: false,
				permitLocalInfile: false,
				multipleStatements: false,
			});
			// Une connexion coupée de force émet une erreur qui ne doit pas faire tomber l'API.
			connection.on("error", () => {});
			return createConnection(connection, admin);
		},

		dropSandbox,

		async close() {
			await admin.end();
		},
	};
}

function createConnection(connection: Connection, admin: Pool): SandboxConnection {
	const threadId = connection.threadId as number;
	const killQuery = () => admin.query(`KILL QUERY ${threadId}`);
	return {
		execute: (statement, sink) => streamStatement(connection, statement, sink, killQuery),
		async cancel() {
			await killQuery();
		},
		destroy() {
			admin.query(`KILL CONNECTION ${threadId}`).catch(() => {});
			connection.destroy();
		},
		async close() {
			await connection.end();
		},
	};
}

type OkPacket = { affectedRows: number | bigint };

/**
 * Lit les lignes au fil de l'eau. Le protocole ne sait pas abandonner un résultat : une fois le plafond
 * atteint, on interrompt la requête côté serveur et on ignore ce qui arrive encore.
 */
function streamStatement(connection: Connection, statement: string, sink: RowSink, killQuery: () => Promise<unknown>): Promise<ExecutedStatement> {
	return new Promise((resolve, reject) => {
		const stream = connection.queryStream(statement);
		let columns: string[] | undefined;
		let okPacket: OkPacket | undefined;
		let capped = false;

		stream.on("fields", (meta: { name(): string }[]) => {
			columns = meta.map((column) => column.name());
		});
		stream.on("data", (row: unknown) => {
			if (columns === undefined) {
				okPacket = row as OkPacket;
				return;
			}
			if (capped) return;
			if (!sink.accept(row as unknown[])) {
				capped = true;
				killQuery().catch(() => {});
			}
		});
		stream.on("error", (error: Error) => {
			// L'interruption que l'on a nous-mêmes provoquée pour plafonner n'est pas une erreur du visiteur.
			if (capped && columns !== undefined) resolve({ kind: "rows", columns });
			else reject(error);
		});
		stream.on("end", () => {
			if (columns !== undefined) resolve({ kind: "rows", columns });
			else resolve({ kind: "done", command: commandOf(statement), affectedRows: Number(okPacket?.affectedRows ?? 0) });
		});
	});
}

/** MariaDB ne nomme pas la commande exécutée : on reprend le premier mot de la requête. */
function commandOf(statement: string): string {
	const withoutComments = statement.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(--\s|#)[^\n]*/g, " ");
	return (withoutComments.trim().split(/\s+/)[0] ?? "OK").toUpperCase();
}
