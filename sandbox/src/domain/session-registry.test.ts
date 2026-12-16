import { beforeEach, describe, expect, it } from "vitest";
import { createSessionRegistry, isSessionId, type SessionRegistry } from "./session-registry.ts";

let clock = 0;
let generated = 0;
let registry: SessionRegistry<string>;

beforeEach(() => {
	clock = 0;
	generated = 0;
	registry = createSessionRegistry<string>({
		maxSessions: 2,
		idleTtlMs: 1000,
		now: () => clock,
		generateId: () => `id-${++generated}`,
	});
});

describe("createSessionRegistry", () => {
	it("crée une session vide, retrouvée ensuite par son identifiant", () => {
		const session = registry.create();
		expect(session).toMatchObject({ id: "id-1" });
		expect(registry.find("id-1")).toBe(session);
		expect(session?.sandboxes.size).toBe(0);
	});

	it("ne retrouve pas une session inconnue", () => {
		expect(registry.find("inconnue")).toBeUndefined();
	});

	it("oublie une session inactive depuis plus que sa durée de vie", () => {
		registry.create();
		clock = 1001;
		expect(registry.find("id-1")).toBeUndefined();
	});

	it("prolonge la durée de vie à chaque utilisation", () => {
		registry.create();
		clock = 900;
		registry.find("id-1");
		clock = 1800;
		expect(registry.find("id-1")).toBeDefined();
	});

	it("refuse une session de plus que le plafond", () => {
		registry.create();
		registry.create();
		expect(registry.create()).toBeUndefined();
	});

	it("libère la place des sessions expirées avant de refuser", () => {
		registry.create();
		registry.create();
		clock = 1001;
		expect(registry.create()).toMatchObject({ id: "id-3" });
	});

	it("n'accepte qu'une requête à la fois par session", () => {
		registry.create();
		expect(registry.acquire("id-1")).toBe(true);
		expect(registry.acquire("id-1")).toBe(false);
		registry.release("id-1");
		expect(registry.acquire("id-1")).toBe(true);
	});

	it("ne fait pas expirer une session occupée par une requête", () => {
		registry.create();
		registry.acquire("id-1");
		clock = 5000;
		expect(registry.takeExpired()).toEqual([]);
		expect(registry.find("id-1")).toBeDefined();
	});

	it("remet les sessions expirées à l'appelant, pour qu'il supprime leurs bacs à sable", () => {
		const session = registry.create();
		session?.sandboxes.set("postgresql", "handle-pg");
		clock = 1001;
		const expired = registry.takeExpired();
		expect(expired.map((entry) => [...entry.sandboxes.values()])).toEqual([["handle-pg"]]);
		expect(registry.takeExpired()).toEqual([]);
	});

	it("remet aussi les sessions expirées repérées par find ou create", () => {
		registry.create();
		clock = 1001;
		registry.find("id-1");
		expect(registry.takeExpired().map((session) => session.id)).toEqual(["id-1"]);
	});

	it("vide tout à l'arrêt, sessions occupées comprises", () => {
		registry.create();
		registry.create();
		registry.acquire("id-1");
		expect(registry.takeAll().map((session) => session.id)).toEqual(["id-1", "id-2"]);
		expect(registry.find("id-2")).toBeUndefined();
	});
});

describe("isSessionId", () => {
	it("accepte 16 octets aléatoires en base64url", () => {
		expect(isSessionId("AbCdEfGhIjKlMnOpQrStUv")).toBe(true);
	});

	it.each(["", "trop-court", "AbCdEfGhIjKlMnOpQrStUv=", "AbCdEfGhIjKlMnOpQrSt/v", 42])("refuse %o", (value) => {
		expect(isSessionId(value)).toBe(false);
	});
});
