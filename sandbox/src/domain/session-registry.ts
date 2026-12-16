import type { Dialect } from "./dialect.ts";

export type Session<Handle> = {
	readonly id: string;
	/** Bac à sable de chaque dialecte, créé à la première requête dans ce dialecte. */
	readonly sandboxes: Map<Dialect, Handle>;
	lastUsedAt: number;
	busy: boolean;
};

export type SessionRegistry<Handle> = {
	create(): Session<Handle> | undefined;
	find(id: string): Session<Handle> | undefined;
	acquire(id: string): boolean;
	release(id: string): void;
	/** Retire les sessions expirées et les rend, pour que l'appelant supprime leurs bacs à sable. */
	takeExpired(): Session<Handle>[];
	takeAll(): Session<Handle>[];
};

export type SessionRegistryOptions = {
	maxSessions: number;
	idleTtlMs: number;
	now: () => number;
	generateId: () => string;
};

const SESSION_ID = /^[A-Za-z0-9_-]{22}$/;

/** 16 octets aléatoires en base64url, sans remplissage. */
export function isSessionId(value: unknown): value is string {
	return typeof value === "string" && SESSION_ID.test(value);
}

export function createSessionRegistry<Handle>(options: SessionRegistryOptions): SessionRegistry<Handle> {
	const sessions = new Map<string, Session<Handle>>();
	const expired: Session<Handle>[] = [];

	const isExpired = (session: Session<Handle>) => !session.busy && options.now() - session.lastUsedAt > options.idleTtlMs;

	const moveExpired = () => {
		for (const session of sessions.values()) {
			if (isExpired(session)) {
				sessions.delete(session.id);
				expired.push(session);
			}
		}
	};

	return {
		create() {
			if (sessions.size >= options.maxSessions) moveExpired();
			if (sessions.size >= options.maxSessions) return undefined;
			const session: Session<Handle> = { id: options.generateId(), sandboxes: new Map(), lastUsedAt: options.now(), busy: false };
			sessions.set(session.id, session);
			return session;
		},
		find(id) {
			const session = sessions.get(id);
			if (session === undefined) return undefined;
			if (isExpired(session)) {
				sessions.delete(id);
				expired.push(session);
				return undefined;
			}
			session.lastUsedAt = options.now();
			return session;
		},
		acquire(id) {
			const session = sessions.get(id);
			if (session === undefined || session.busy) return false;
			session.busy = true;
			return true;
		},
		release(id) {
			const session = sessions.get(id);
			if (session === undefined) return;
			session.busy = false;
			session.lastUsedAt = options.now();
		},
		takeExpired() {
			moveExpired();
			return expired.splice(0);
		},
		takeAll() {
			const all = [...expired.splice(0), ...sessions.values()];
			sessions.clear();
			return all;
		},
	};
}
