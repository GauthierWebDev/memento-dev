import { beforeEach, describe, expect, it } from "vitest";
import type { Dialect } from "../domain/dialect.ts";
import { DEFAULT_LIMITS } from "../domain/query-policy.ts";
import { createSessionRegistry } from "../domain/session-registry.ts";
import type { SandboxConnection, SqlEngine } from "./ports.ts";
import { createSandboxService, type SandboxService } from "./sandbox-service.ts";

type FakeEngine = SqlEngine<string> & { created: string[]; dropped: string[]; closedConnections: number; failCreation: boolean; closed: boolean };

function fakeEngine(dialect: Dialect): FakeEngine {
	let counter = 0;
	const engine: FakeEngine = {
		dialect,
		created: [],
		dropped: [],
		closedConnections: 0,
		failCreation: false,
		closed: false,
		async prepare() {},
		async isPrepared() {
			return true;
		},
		async createSandbox() {
			if (engine.failCreation) throw new Error("connect ECONNREFUSED");
			const handle = `${dialect}-${++counter}`;
			engine.created.push(handle);
			return handle;
		},
		async connect(handle) {
			const connection: SandboxConnection = {
				async execute(statement, rows) {
					if (statement === "SELECT handle") {
						rows.accept([handle]);
						return { kind: "rows", columns: ["handle"] };
					}
					if (statement === "SLOW") await new Promise((resolve) => setTimeout(resolve, 20));
					return { kind: "done", command: "SELECT", affectedRows: 0 };
				},
				async cancel() {},
				destroy() {},
				async close() {
					engine.closedConnections += 1;
				},
			};
			return connection;
		},
		async dropSandbox(handle) {
			engine.dropped.push(handle);
		},
		async close() {
			engine.closed = true;
		},
	};
	return engine;
}

let clock = 0;
let ids = 0;
let postgresql: FakeEngine;
let mariadb: FakeEngine;
let service: SandboxService;

beforeEach(() => {
	clock = 0;
	ids = 0;
	postgresql = fakeEngine("postgresql");
	mariadb = fakeEngine("mariadb");
	const registry = createSessionRegistry<unknown>({ maxSessions: 2, idleTtlMs: 1000, now: () => clock, generateId: () => `session-${++ids}` });
	service = createSandboxService({ engines: { postgresql, mariadb }, registry, limits: DEFAULT_LIMITS, cancelGraceMs: 100 });
});

const select = (dialect: Dialect) => ({ dialect, statements: ["SELECT handle"] });

describe("createSandboxService", () => {
	it("crée une session et son bac à sable à la première requête", async () => {
		const result = await service.run(undefined, select("postgresql"));
		expect(result).toMatchObject({ ok: true, sessionId: "session-1", outcomes: [{ status: "rows", rows: [["postgresql-1"]] }] });
		expect(postgresql.closedConnections).toBe(1);
	});

	it("réutilise le bac à sable de la session aux requêtes suivantes", async () => {
		await service.run(undefined, select("postgresql"));
		const result = await service.run("session-1", select("postgresql"));
		expect(result).toMatchObject({ sessionId: "session-1", outcomes: [{ rows: [["postgresql-1"]] }] });
		expect(postgresql.created).toEqual(["postgresql-1"]);
	});

	it("donne à chaque dialecte son propre bac à sable dans la même session", async () => {
		await service.run(undefined, select("postgresql"));
		const result = await service.run("session-1", select("mariadb"));
		expect(result).toMatchObject({ sessionId: "session-1", outcomes: [{ rows: [["mariadb-1"]] }] });
	});

	it("ouvre une nouvelle session pour un identifiant inconnu ou expiré", async () => {
		await service.run(undefined, select("postgresql"));
		clock = 5000;
		expect(await service.run("session-1", select("postgresql"))).toMatchObject({ sessionId: "session-2" });
		expect(await service.run("inconnue", select("postgresql"))).toMatchObject({ sessionId: "session-3" });
	});

	it("refuse une nouvelle session quand la sandbox est pleine", async () => {
		await service.run(undefined, select("postgresql"));
		await service.run(undefined, select("postgresql"));
		expect(await service.run(undefined, select("postgresql"))).toEqual({ ok: false, reason: "full" });
	});

	it("refuse une seconde requête simultanée dans la même session", async () => {
		await service.run(undefined, select("postgresql"));
		const first = service.run("session-1", { dialect: "postgresql", statements: ["SLOW"] });
		expect(await service.run("session-1", select("postgresql"))).toEqual({ ok: false, reason: "busy", sessionId: "session-1" });
		expect(await first).toMatchObject({ ok: true });
		expect(await service.run("session-1", select("postgresql"))).toMatchObject({ ok: true });
	});

	it("signale un moteur indisponible sans bloquer la session", async () => {
		postgresql.failCreation = true;
		expect(await service.run(undefined, select("postgresql"))).toEqual({ ok: false, reason: "unavailable", sessionId: "session-1" });
		postgresql.failCreation = false;
		expect(await service.run("session-1", select("postgresql"))).toMatchObject({ ok: true });
	});

	it("réinitialise le bac à sable d'un dialecte", async () => {
		await service.run(undefined, select("postgresql"));
		expect(await service.reset("session-1", "postgresql")).toEqual({ ok: true, sessionId: "session-1" });
		expect(postgresql.dropped).toEqual(["postgresql-1"]);
		expect(await service.run("session-1", select("postgresql"))).toMatchObject({ outcomes: [{ rows: [["postgresql-2"]] }] });
	});

	it("supprime les bacs à sable des sessions expirées", async () => {
		await service.run(undefined, select("postgresql"));
		await service.run("session-1", select("mariadb"));
		clock = 5000;
		expect(await service.reapExpired()).toBe(1);
		expect(postgresql.dropped).toEqual(["postgresql-1"]);
		expect(mariadb.dropped).toEqual(["mariadb-1"]);
	});

	it("supprime tout et ferme les moteurs à l'arrêt", async () => {
		await service.run(undefined, select("postgresql"));
		await service.shutdown();
		expect(postgresql.dropped).toEqual(["postgresql-1"]);
		expect(postgresql.closed && mariadb.closed).toBe(true);
	});
});
