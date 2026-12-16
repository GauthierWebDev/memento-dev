import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Socket } from "node:net";
import pg from "pg";
import Cursor from "pg-cursor";
import type { ExecutedStatement, RowSink, SandboxConnection, SqlEngine } from "../application/ports.ts";
import type { Limits } from "../domain/query-policy.ts";

export type PostgresqlHandle = { database: string; role: string; password: string };

export type PostgresqlEngineOptions = { host: string; port: number; adminUser: string; adminPassword: string; limits: Limits };

const SANDBOX_PREFIX = "sbx_";
const TEMPLATE_DATABASE = "bank_template";
const SEEDS = ["schema.postgresql.sql", "data.sql", "sequences.postgresql.sql"];
const BATCH_SIZE = 100;

// Dates et durées rendues telles que PostgreSQL les écrit : un objet Date les décalerait selon le fuseau de l'API.
const RAW_TEXT_TYPES = new Set([1082, 1083, 1114, 1184, 1186, 1266]);
const types = {
	getTypeParser: ((oid: number, format?: string) =>
		RAW_TEXT_TYPES.has(oid) ? (value: string) => value : pg.types.getTypeParser(oid, format as "text")) as typeof pg.types.getTypeParser,
};

/**
 * Un bac à sable = une base clonée depuis le modèle de la banque, possédée par un rôle sans privilège
 * qui ne peut se connecter qu'à elle. Les délais et l'annulation sont imposés par l'API (connexion
 * d'administration), car un visiteur peut modifier les réglages de sa propre session.
 */
export function createPostgresqlEngine(options: PostgresqlEngineOptions): SqlEngine<PostgresqlHandle> {
	const connectionBase = { host: options.host, port: options.port };
	const admin = new pg.Pool({ ...connectionBase, user: options.adminUser, password: options.adminPassword, database: "postgres", max: 4 });
	// Un redémarrage du serveur coupe les connexions au repos : le pool les remplace, l'API ne doit pas tomber.
	admin.on("error", () => {});
	// Au-delà, la connexion est coupée : une valeur géante ne doit jamais s'accumuler dans l'API.
	const statementByteLimit = options.limits.maxResultBytes * 2 + 1024 * 1024;
	const identifier = (name: string) => pg.escapeIdentifier(name);

	const withAdminOn = async <Result>(database: string, work: (client: pg.Client) => Promise<Result>) => {
		const client = new pg.Client({ ...connectionBase, user: options.adminUser, password: options.adminPassword, database });
		await client.connect();
		try {
			return await work(client);
		} finally {
			await client.end();
		}
	};

	const dropSandbox = async ({ database, role }: PostgresqlHandle) => {
		await admin.query(`DROP DATABASE IF EXISTS ${identifier(database)} WITH (FORCE)`);
		await admin.query(`DROP ROLE IF EXISTS ${identifier(role)}`);
	};

	return {
		dialect: "postgresql",

		async prepare() {
			const leftovers = await admin.query<{ datname: string }>(`SELECT datname FROM pg_database WHERE datname LIKE '${SANDBOX_PREFIX}%'`);
			for (const { datname } of leftovers.rows) await admin.query(`DROP DATABASE IF EXISTS ${identifier(datname)} WITH (FORCE)`);
			const roles = await admin.query<{ rolname: string }>(`SELECT rolname FROM pg_roles WHERE rolname LIKE '${SANDBOX_PREFIX}%'`);
			for (const { rolname } of roles.rows) await admin.query(`DROP ROLE IF EXISTS ${identifier(rolname)}`);

			await admin.query(`DROP DATABASE IF EXISTS ${TEMPLATE_DATABASE} WITH (FORCE)`);
			await admin.query(`CREATE DATABASE ${TEMPLATE_DATABASE}`);
			await withAdminOn(TEMPLATE_DATABASE, async (client) => {
				for (const seed of SEEDS) await client.query(await readFile(new URL(`../../seeds/${seed}`, import.meta.url), "utf-8"));
			});
			// Personne d'autre que l'administration ne se connecte au modèle ni aux bases système.
			for (const database of [TEMPLATE_DATABASE, "postgres", "template1"]) {
				await admin.query(`REVOKE CONNECT ON DATABASE ${identifier(database)} FROM PUBLIC`);
			}
		},

		async isPrepared() {
			const template = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [TEMPLATE_DATABASE]);
			return template.rowCount === 1;
		},

		async createSandbox() {
			const name = `${SANDBOX_PREFIX}${randomBytes(12).toString("hex")}`;
			const handle: PostgresqlHandle = { database: name, role: name, password: randomBytes(24).toString("hex") };
			const role = identifier(name);
			try {
				await admin.query(
					`CREATE ROLE ${role} LOGIN PASSWORD ${pg.escapeLiteral(handle.password)} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 3`,
				);
				// Défense en profondeur : le vrai délai est imposé par l'API.
				await admin.query(`ALTER ROLE ${role} SET statement_timeout = ${options.limits.statementTimeoutMs * 2}`);
				await admin.query(`ALTER ROLE ${role} SET idle_in_transaction_session_timeout = 10000`);
				await admin.query(`CREATE DATABASE ${role} TEMPLATE ${TEMPLATE_DATABASE} OWNER ${role}`);
				await admin.query(`REVOKE CONNECT ON DATABASE ${role} FROM PUBLIC`);
				// Le clone garde l'administration comme propriétaire des tables : on les donne à la session.
				await withAdminOn(name, (client) =>
					client.query(`DO $$ DECLARE target record; BEGIN
						FOR target IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
							EXECUTE format('ALTER TABLE public.%I OWNER TO %I', target.tablename, ${pg.escapeLiteral(name)});
						END LOOP;
					END $$`),
				);
				return handle;
			} catch (error) {
				await dropSandbox(handle).catch(() => {});
				throw error;
			}
		},

		async connect(handle) {
			const socket = new Socket();
			const guard = createByteGuard(socket);
			const client = new pg.Client({ ...connectionBase, user: handle.role, password: handle.password, database: handle.database, types, stream: () => socket });
			// Une connexion coupée de force émet une erreur qui ne doit pas faire tomber l'API.
			client.on("error", () => {});
			await client.connect();
			const { rows } = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
			const pid = (rows[0] as { pid: number }).pid;
			return createConnection({ client, socket, guard, pid, admin, statementByteLimit });
		},

		dropSandbox,

		async close() {
			await admin.end();
		},
	};
}

type ByteGuard = { received: number; limit: number; exceeded: boolean };

/** Compte les octets reçus du serveur et coupe le socket au-delà de la limite de la requête en cours. */
function createByteGuard(socket: Socket): ByteGuard {
	const guard: ByteGuard = { received: 0, limit: Number.POSITIVE_INFINITY, exceeded: false };
	socket.on("data", (chunk: Buffer) => {
		guard.received += chunk.length;
		if (guard.received > guard.limit && !guard.exceeded) {
			guard.exceeded = true;
			socket.destroy();
		}
	});
	return guard;
}

type ConnectionParts = { client: pg.Client; socket: Socket; guard: ByteGuard; pid: number; admin: pg.Pool; statementByteLimit: number };

function createConnection({ client, socket, guard, pid, admin, statementByteLimit }: ConnectionParts): SandboxConnection {
	return {
		async execute(statement, sink) {
			guard.received = 0;
			guard.limit = statementByteLimit;
			const cursor = client.query(new Cursor(statement, [], { rowMode: "array", types }));
			try {
				return await readAll(cursor, sink);
			} catch (error) {
				if (guard.exceeded) throw new Error("Le résultat est trop volumineux : la lecture a été interrompue.");
				throw error;
			} finally {
				guard.limit = Number.POSITIVE_INFINITY;
				if (!socket.destroyed) await cursor.close().catch(() => {});
			}
		},
		async cancel() {
			await admin.query("SELECT pg_cancel_backend($1)", [pid]);
		},
		destroy() {
			admin.query("SELECT pg_terminate_backend($1)", [pid]).catch(() => {});
		},
		async close() {
			if (!socket.destroyed) await client.end();
		},
	};
}

/** Lit par paquets et s'arrête dès que le collecteur refuse une ligne : la suite n'est jamais transférée. */
async function readAll(cursor: Cursor, sink: RowSink): Promise<ExecutedStatement> {
	for (;;) {
		const { rows, result } = await readBatch(cursor);
		const columns = result?.fields.map((field) => field.name) ?? [];
		for (const row of rows) {
			if (!sink.accept(row as unknown[])) return { kind: "rows", columns };
		}
		if (rows.length < BATCH_SIZE) {
			if (columns.length > 0) return { kind: "rows", columns };
			return { kind: "done", command: result?.command ?? "OK", affectedRows: result?.rowCount ?? null };
		}
	}
}

function readBatch(cursor: Cursor): Promise<{ rows: unknown[]; result: pg.QueryResult | undefined }> {
	return new Promise((resolve, reject) => {
		cursor.read(BATCH_SIZE, (error, rows, result) => (error ? reject(error) : resolve({ rows, result })));
	});
}
