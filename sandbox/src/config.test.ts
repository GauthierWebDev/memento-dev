import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

const required = { POSTGRES_ADMIN_PASSWORD: "pg-secret", MARIADB_ADMIN_PASSWORD: "maria-secret" };

describe("readConfig", () => {
	it("applique les valeurs par défaut de production", () => {
		expect(readConfig(required)).toEqual({
			port: 3100,
			trustProxy: false,
			frameAncestors: "https://memento-dev.fr",
			maxSessions: 25,
			idleTtlMs: 20 * 60 * 1000,
			postgresql: { host: "postgresql", port: 5432, adminUser: "postgres", adminPassword: "pg-secret" },
			mariadb: { host: "mariadb", port: 3306, adminUser: "root", adminPassword: "maria-secret" },
		});
	});

	it("lit les surcharges", () => {
		expect(readConfig({ ...required, PORT: "8080", TRUST_PROXY: "1", SANDBOX_MAX_SESSIONS: "5", POSTGRES_HOST: "localhost", POSTGRES_PORT: "55432" })).toMatchObject({
			port: 8080,
			trustProxy: true,
			maxSessions: 5,
			postgresql: { host: "localhost", port: 55432 },
		});
	});

	it("refuse de démarrer sans les mots de passe d'administration", () => {
		expect(() => readConfig({})).toThrow(/POSTGRES_ADMIN_PASSWORD/);
		expect(() => readConfig({ POSTGRES_ADMIN_PASSWORD: "x" })).toThrow(/MARIADB_ADMIN_PASSWORD/);
	});

	it("refuse un nombre invalide", () => {
		expect(() => readConfig({ ...required, PORT: "abc" })).toThrow(/PORT/);
	});
});
