import { mkdtemp, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ResetResult, RunResult, SandboxService } from "../application/sandbox-service.ts";
import type { Dialect } from "../domain/dialect.ts";
import { DEFAULT_LIMITS, type QueryRequest } from "../domain/query-policy.ts";
import { createRateLimiter } from "../domain/rate-limiter.ts";
import { createHttpServer } from "./http-server.ts";

const SESSION = "AbCdEfGhIjKlMnOpQrStUv";

type Call = { sessionId: string | undefined; request?: QueryRequest; dialect?: Dialect };

let calls: Call[];
let nextRun: RunResult;
let server: ReturnType<typeof createHttpServer>;
let baseUrl: string;
let tokens: number;

const service: SandboxService = {
	async run(sessionId, request) {
		calls.push({ sessionId, request });
		return nextRun;
	},
	async reset(sessionId, dialect): Promise<ResetResult> {
		calls.push({ sessionId, dialect });
		return { ok: true, sessionId: SESSION };
	},
	async reapExpired() {
		return 0;
	},
	async shutdown() {},
};

async function start(trustProxy: boolean) {
	const publicDirectory = await mkdtemp(join(tmpdir(), "sandbox-public-"));
	await writeFile(join(publicDirectory, "index.html"), "<!doctype html><title>Sandbox</title>");
	await writeFile(join(publicDirectory, "app.js"), "console.log('app');");
	await writeFile(join(publicDirectory, "style.css"), "body{}");
	server = createHttpServer({
		service,
		limits: DEFAULT_LIMITS,
		rateLimiter: createRateLimiter({ capacity: tokens, refillPerSecond: 0, now: () => 0 }),
		publicDirectory,
		trustProxy,
		frameAncestors: "https://memento-dev.fr",
		maxBodyBytes: 1000,
	});
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
	fetch(`${baseUrl}${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

beforeEach(() => {
	calls = [];
	tokens = 100;
	nextRun = { ok: true, sessionId: SESSION, outcomes: [{ statement: "SELECT 1", status: "rows", columns: ["n"], rows: [[1]], truncated: false, durationMs: 2 }] };
});

afterEach(async () => {
	await new Promise((resolve) => server.close(resolve));
});

describe("POST /api/run", () => {
	beforeEach(() => start(false));

	it("exécute le script et rend l'identifiant de session avec les résultats", async () => {
		const response = await post("/api/run", { dialect: "postgresql", script: "SELECT 1" });
		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(await response.json()).toEqual({ sessionId: SESSION, results: nextRun.ok && nextRun.outcomes });
		expect(calls).toEqual([{ sessionId: undefined, request: { dialect: "postgresql", statements: ["SELECT 1"] } }]);
	});

	it("transmet l'identifiant de session reçu dans l'en-tête", async () => {
		await post("/api/run", { dialect: "mariadb", script: "SELECT 1" }, { "x-sandbox-session": SESSION });
		expect(calls[0]?.sessionId).toBe(SESSION);
	});

	it("ignore un identifiant de session mal formé", async () => {
		await post("/api/run", { dialect: "mariadb", script: "SELECT 1" }, { "x-sandbox-session": "../../etc" });
		expect(calls[0]?.sessionId).toBeUndefined();
	});

	it("refuse une requête invalide avec un message", async () => {
		const response = await post("/api/run", { dialect: "oracle", script: "SELECT 1" });
		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error: "Dialecte inconnu." });
		expect(calls).toEqual([]);
	});

	it("refuse un corps qui n'est pas du JSON", async () => {
		const response = await fetch(`${baseUrl}/api/run`, { method: "POST", headers: { "content-type": "application/json" }, body: "{oops" });
		expect(response.status).toBe(400);
	});

	it("refuse un autre type de contenu, pour bloquer les formulaires d'autres sites", async () => {
		const response = await fetch(`${baseUrl}/api/run`, { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
		expect(response.status).toBe(415);
	});

	it("refuse un corps trop gros sans le lire en entier", async () => {
		const response = await post("/api/run", { dialect: "postgresql", script: "x".repeat(5000) });
		expect(response.status).toBe(413);
	});

	it.each([
		[{ ok: false, reason: "full" } as const, 503],
		[{ ok: false, reason: "busy", sessionId: SESSION } as const, 409],
		[{ ok: false, reason: "unavailable", sessionId: SESSION } as const, 503],
	])("traduit %o en statut %i avec un message", async (result, status) => {
		nextRun = result;
		const response = await post("/api/run", { dialect: "postgresql", script: "SELECT 1" });
		expect(response.status).toBe(status);
		expect(await response.json()).toMatchObject({ error: expect.any(String) });
	});

	it("limite le débit par visiteur", async () => {
		await server.close();
		tokens = 1;
		await start(false);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" })).status).toBe(200);
		const limited = await post("/api/run", { dialect: "postgresql", script: "SELECT 1" });
		expect(limited.status).toBe(429);
		expect(limited.headers.get("retry-after")).toBeTruthy();
	});
});

describe("adresse du visiteur derrière nginx", () => {
	it("compte le débit par X-Real-IP quand le proxy est de confiance", async () => {
		tokens = 1;
		await start(true);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" }, { "x-real-ip": "1.1.1.1" })).status).toBe(200);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" }, { "x-real-ip": "2.2.2.2" })).status).toBe(200);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" }, { "x-real-ip": "1.1.1.1" })).status).toBe(429);
	});

	it("ignore X-Real-IP sans proxy de confiance, pour qu'on ne contourne pas la limite", async () => {
		tokens = 1;
		await start(false);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" }, { "x-real-ip": "1.1.1.1" })).status).toBe(200);
		expect((await post("/api/run", { dialect: "postgresql", script: "SELECT 1" }, { "x-real-ip": "2.2.2.2" })).status).toBe(429);
	});
});

describe("POST /api/reset", () => {
	beforeEach(() => start(false));

	it("réinitialise le bac à sable du dialecte", async () => {
		const response = await post("/api/reset", { dialect: "mariadb" }, { "x-sandbox-session": SESSION });
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ sessionId: SESSION });
		expect(calls).toEqual([{ sessionId: SESSION, dialect: "mariadb" }]);
	});

	it("refuse un dialecte inconnu", async () => {
		expect((await post("/api/reset", { dialect: "oracle" })).status).toBe(400);
	});
});

describe("interface et en-têtes", () => {
	beforeEach(() => start(false));

	it("sert la page et ses fichiers avec le bon type", async () => {
		const page = await fetch(`${baseUrl}/`);
		expect(page.status).toBe(200);
		expect(page.headers.get("content-type")).toMatch(/text\/html/);
		expect((await fetch(`${baseUrl}/app.js`)).headers.get("content-type")).toMatch(/javascript/);
		expect((await fetch(`${baseUrl}/style.css`)).headers.get("content-type")).toMatch(/text\/css/);
	});

	it("n'autorise l'intégration en iframe que sur le site", async () => {
		const page = await fetch(`${baseUrl}/`);
		expect(page.headers.get("content-security-policy")).toContain("frame-ancestors 'self' https://memento-dev.fr");
		expect(page.headers.get("x-content-type-options")).toBe("nosniff");
	});

	it("ne sert aucun autre fichier", async () => {
		for (const path of ["/../package.json", "/%2e%2e/package.json", "/index.html.bak", "/api/inconnue"]) {
			expect((await fetch(`${baseUrl}${path}`)).status).toBe(404);
		}
	});

	it("refuse une méthode non prévue", async () => {
		expect((await fetch(`${baseUrl}/api/run`)).status).toBe(405);
	});

	it("répond au contrôle de santé", async () => {
		expect(await (await fetch(`${baseUrl}/api/health`)).json()).toEqual({ ok: true });
	});
});
