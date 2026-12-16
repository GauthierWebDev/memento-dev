import type { Dialect } from "../domain/dialect.ts";
import type { Limits, QueryRequest } from "../domain/query-policy.ts";
import type { Session, SessionRegistry } from "../domain/session-registry.ts";
import type { SqlEngine } from "./ports.ts";
import { runScript, type StatementOutcome } from "./run-script.ts";

export type RunResult =
	| { ok: true; sessionId: string; outcomes: StatementOutcome[] }
	| { ok: false; reason: "full" }
	| { ok: false; reason: "busy" | "unavailable"; sessionId: string };

export type ResetResult = { ok: true; sessionId: string } | { ok: false; reason: "full" } | { ok: false; reason: "busy"; sessionId: string };

export type SandboxService = {
	run(sessionId: string | undefined, request: QueryRequest): Promise<RunResult>;
	reset(sessionId: string | undefined, dialect: Dialect): Promise<ResetResult>;
	/** Supprime les bacs à sable des sessions inactives ; renvoie le nombre de sessions retirées. */
	reapExpired(): Promise<number>;
	shutdown(): Promise<void>;
};

export type SandboxServiceOptions = {
	engines: Record<Dialect, SqlEngine<unknown>>;
	registry: SessionRegistry<unknown>;
	limits: Limits;
	cancelGraceMs: number;
	logError?: (error: unknown) => void;
};

export function createSandboxService(options: SandboxServiceOptions): SandboxService {
	const { engines, registry } = options;
	const logError = options.logError ?? ((error: unknown) => console.error(error));

	const findOrCreate = (sessionId: string | undefined) => (sessionId === undefined ? undefined : registry.find(sessionId)) ?? registry.create();

	const dropSandboxes = async (session: Session<unknown>) => {
		for (const [dialect, handle] of session.sandboxes) {
			await engines[dialect].dropSandbox(handle).catch(logError);
		}
		session.sandboxes.clear();
	};

	return {
		async run(sessionId, request) {
			// Tout ce qui précède le premier await est synchrone : deux requêtes simultanées ne peuvent pas acquérir la même session.
			const session = findOrCreate(sessionId);
			if (session === undefined) return { ok: false, reason: "full" };
			if (!registry.acquire(session.id)) return { ok: false, reason: "busy", sessionId: session.id };
			const engine = engines[request.dialect];
			try {
				let handle = session.sandboxes.get(request.dialect);
				if (handle === undefined) {
					handle = await engine.createSandbox();
					session.sandboxes.set(request.dialect, handle);
				}
				const connection = await engine.connect(handle);
				try {
					const outcomes = await runScript(connection, request.statements, { limits: options.limits, cancelGraceMs: options.cancelGraceMs });
					return { ok: true, sessionId: session.id, outcomes };
				} finally {
					await connection.close().catch(() => {});
				}
			} catch (error) {
				logError(error);
				return { ok: false, reason: "unavailable", sessionId: session.id };
			} finally {
				registry.release(session.id);
			}
		},

		async reset(sessionId, dialect) {
			const session = findOrCreate(sessionId);
			if (session === undefined) return { ok: false, reason: "full" };
			if (!registry.acquire(session.id)) return { ok: false, reason: "busy", sessionId: session.id };
			try {
				const handle = session.sandboxes.get(dialect);
				session.sandboxes.delete(dialect);
				if (handle !== undefined) await engines[dialect].dropSandbox(handle).catch(logError);
				return { ok: true, sessionId: session.id };
			} finally {
				registry.release(session.id);
			}
		},

		async reapExpired() {
			const expired = registry.takeExpired();
			for (const session of expired) await dropSandboxes(session);
			return expired.length;
		},

		async shutdown() {
			for (const session of registry.takeAll()) await dropSandboxes(session);
			for (const engine of Object.values(engines)) await engine.close().catch(logError);
		},
	};
}
