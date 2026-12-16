import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Limits } from "../domain/query-policy.ts";
import type { ExecutedStatement, RowSink, SandboxConnection } from "./ports.ts";
import { runScript } from "./run-script.ts";

const limits: Limits = { maxScriptBytes: 1000, maxStatements: 10, maxRows: 2, maxResultBytes: 10_000, statementTimeoutMs: 1000 };
const CANCEL_GRACE_MS = 500;

type Behaviour = (collector: RowSink) => Promise<ExecutedStatement>;

function fakeConnection(behaviours: Record<string, Behaviour | "hang">) {
	let rejectRunning: ((error: Error) => void) | undefined;
	const connection = {
		executed: [] as string[],
		cancelled: 0,
		destroyed: 0,
		cancelWorks: true,
		async execute(statement: string, collector: RowSink) {
			connection.executed.push(statement);
			const behaviour = behaviours[statement];
			if (behaviour === undefined) throw new Error(`requête inattendue : ${statement}`);
			if (behaviour === "hang") return hang();
			return behaviour(collector);
		},
		async cancel() {
			connection.cancelled += 1;
			if (connection.cancelWorks) rejectRunning?.(new Error("canceling statement due to user request"));
		},
		destroy() {
			connection.destroyed += 1;
		},
		async close() {},
	};
	// Une requête qui ne rend jamais la main, sauf si l'annulation la fait échouer.
	const hang = () =>
		new Promise<ExecutedStatement>((_resolve, reject) => {
			rejectRunning = reject;
		});
	return connection satisfies SandboxConnection;
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("runScript", () => {
	it("exécute les requêtes dans l'ordre et rend les lignes et les commandes", async () => {
		const connection = fakeConnection({
			"SELECT 1": async (collector) => {
				collector.accept([1]);
				return { kind: "rows", columns: ["?column?"] };
			},
			"DELETE FROM t": async () => ({ kind: "done", command: "DELETE", affectedRows: 3 }),
		});
		const outcomes = await runScript(connection, ["SELECT 1", "DELETE FROM t"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		expect(outcomes).toEqual([
			{ statement: "SELECT 1", status: "rows", columns: ["?column?"], rows: [[1]], truncated: false, durationMs: 0 },
			{ statement: "DELETE FROM t", status: "done", command: "DELETE", affectedRows: 3, durationMs: 0 },
		]);
	});

	it("signale la troncature quand le résultat dépasse le plafond", async () => {
		const connection = fakeConnection({
			"SELECT n": async (collector) => {
				for (const value of [1, 2, 3]) if (!collector.accept([value])) break;
				return { kind: "rows", columns: ["n"] };
			},
		});
		const [outcome] = await runScript(connection, ["SELECT n"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		expect(outcome).toMatchObject({ status: "rows", rows: [[1], [2]], truncated: true });
	});

	it("s'arrête à la première erreur et marque les requêtes suivantes comme non exécutées", async () => {
		const connection = fakeConnection({
			"INSERT bad": async () => {
				throw new Error('relation "t" does not exist');
			},
		});
		const outcomes = await runScript(connection, ["INSERT bad", "SELECT 2"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		expect(outcomes).toEqual([
			{ statement: "INSERT bad", status: "error", message: 'relation "t" does not exist', durationMs: 0 },
			{ statement: "SELECT 2", status: "skipped" },
		]);
		expect(connection.executed).toEqual(["INSERT bad"]);
	});

	it("annule une requête trop longue depuis l'extérieur, puis arrête le script", async () => {
		const connection = fakeConnection({ "SELECT pg_sleep(60)": "hang" });
		const pending = runScript(connection, ["SELECT pg_sleep(60)", "SELECT 2"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		await vi.advanceTimersByTimeAsync(limits.statementTimeoutMs);
		expect(await pending).toEqual([
			{ statement: "SELECT pg_sleep(60)", status: "timeout", durationMs: 1000 },
			{ statement: "SELECT 2", status: "skipped" },
		]);
		expect(connection.cancelled).toBe(1);
		expect(connection.destroyed).toBe(0);
	});

	it("signale le dépassement même si le moteur rend la main normalement après l'annulation", async () => {
		// MariaDB : un SLEEP() interrompu par KILL QUERY rend 1 au lieu d'échouer.
		let finish: (() => void) | undefined;
		const connection = fakeConnection({
			"SELECT SLEEP(60)": () =>
				new Promise<ExecutedStatement>((resolve) => {
					finish = () => resolve({ kind: "rows", columns: ["SLEEP(60)"] });
				}),
		});
		connection.cancel = async () => {
			connection.cancelled += 1;
			finish?.();
		};
		const pending = runScript(connection, ["SELECT SLEEP(60)", "SELECT 2"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		await vi.advanceTimersByTimeAsync(limits.statementTimeoutMs);
		expect(await pending).toEqual([
			{ statement: "SELECT SLEEP(60)", status: "timeout", durationMs: 1000 },
			{ statement: "SELECT 2", status: "skipped" },
		]);
	});

	it("coupe la connexion si l'annulation ne prend pas, sans attendre la requête", async () => {
		const connection = fakeConnection({ "SELECT forever()": "hang" });
		connection.cancelWorks = false;
		const pending = runScript(connection, ["SELECT forever()"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		await vi.advanceTimersByTimeAsync(limits.statementTimeoutMs + CANCEL_GRACE_MS);
		expect(await pending).toEqual([{ statement: "SELECT forever()", status: "timeout", durationMs: 1500 }]);
		expect(connection.destroyed).toBe(1);
	});

	it("convertit les valeurs pour l'affichage", async () => {
		const connection = fakeConnection({
			"SELECT big": async (collector) => {
				collector.accept([12n]);
				return { kind: "rows", columns: ["big"] };
			},
		});
		const [outcome] = await runScript(connection, ["SELECT big"], { limits, cancelGraceMs: CANCEL_GRACE_MS });
		expect(outcome).toMatchObject({ rows: [["12"]] });
	});
});
