import { createRowCollector, toDisplayValue, type DisplayValue, type Limits } from "../domain/query-policy.ts";
import type { ExecutedStatement, SandboxConnection } from "./ports.ts";

export type StatementOutcome = { statement: string } & (
	| { status: "rows"; columns: string[]; rows: DisplayValue[][]; truncated: boolean; durationMs: number }
	| { status: "done"; command: string; affectedRows: number | null; durationMs: number }
	| { status: "error"; message: string; durationMs: number }
	| { status: "timeout"; durationMs: number }
	| { status: "skipped" }
);

export type RunScriptOptions = { limits: Limits; cancelGraceMs: number };

/**
 * Exécute les requêtes une à une, chacune avec un délai imposé par l'API : à l'échéance, la requête
 * est annulée depuis l'extérieur, et la connexion coupée si l'annulation ne prend pas.
 * Le script s'arrête à la première erreur, comme le ferait une transaction.
 */
export async function runScript(connection: SandboxConnection, statements: string[], options: RunScriptOptions): Promise<StatementOutcome[]> {
	const outcomes: StatementOutcome[] = [];
	let stopped = false;
	for (const statement of statements) {
		if (stopped) {
			outcomes.push({ statement, status: "skipped" });
			continue;
		}
		const outcome = await runStatement(connection, statement, options);
		outcomes.push(outcome);
		stopped = outcome.status === "error" || outcome.status === "timeout";
	}
	return outcomes;
}

async function runStatement(connection: SandboxConnection, statement: string, { limits, cancelGraceMs }: RunScriptOptions): Promise<StatementOutcome> {
	const collector = createRowCollector(limits);
	const startedAt = Date.now();
	const elapsed = () => Date.now() - startedAt;
	let timedOut = false;
	let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
	let graceTimer: ReturnType<typeof setTimeout> | undefined;

	const execution = connection.execute(statement, { accept: (row) => collector.accept(row.map(toDisplayValue)) });
	// Une requête abandonnée peut encore échouer plus tard : son erreur ne doit pas remonter.
	execution.catch(() => {});
	const abandoned = new Promise<"abandoned">((resolve) => {
		timeoutTimer = setTimeout(() => {
			timedOut = true;
			connection.cancel().catch(() => {});
			graceTimer = setTimeout(() => {
				connection.destroy();
				resolve("abandoned");
			}, cancelGraceMs);
		}, limits.statementTimeoutMs);
	});

	try {
		const result: ExecutedStatement | "abandoned" = await Promise.race([execution, abandoned]);
		// Une requête annulée peut rendre la main sans erreur (SLEEP() sous MariaDB) : son résultat est incomplet.
		if (result === "abandoned" || timedOut) return { statement, status: "timeout", durationMs: elapsed() };
		if (result.kind === "rows") {
			return { statement, status: "rows", columns: result.columns, rows: collector.rows, truncated: collector.truncated, durationMs: elapsed() };
		}
		return { statement, status: "done", command: result.command, affectedRows: result.affectedRows, durationMs: elapsed() };
	} catch (error) {
		if (timedOut) return { statement, status: "timeout", durationMs: elapsed() };
		return { statement, status: "error", message: error instanceof Error ? error.message : String(error), durationMs: elapsed() };
	} finally {
		clearTimeout(timeoutTimer);
		clearTimeout(graceTimer);
	}
}
