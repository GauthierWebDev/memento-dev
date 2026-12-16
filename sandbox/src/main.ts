import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { createMariadbEngine } from "./adapters/mariadb-engine.ts";
import { createHttpServer } from "./adapters/http-server.ts";
import { createPostgresqlEngine } from "./adapters/postgresql-engine.ts";
import type { SqlEngine } from "./application/ports.ts";
import { createSandboxService } from "./application/sandbox-service.ts";
import { readConfig } from "./config.ts";
import { DEFAULT_LIMITS } from "./domain/query-policy.ts";
import { createRateLimiter } from "./domain/rate-limiter.ts";
import { createSessionRegistry } from "./domain/session-registry.ts";

const MAINTENANCE_INTERVAL_MS = 60_000;

const config = readConfig(process.env);
const limits = DEFAULT_LIMITS;
const engines = {
	postgresql: createPostgresqlEngine({ ...config.postgresql, limits }),
	mariadb: createMariadbEngine({ ...config.mariadb, limits }),
};

/** Les moteurs peuvent finir de démarrer après l'API : on réessaie avant d'abandonner. */
async function prepare(engine: SqlEngine<unknown>) {
	for (let attempt = 1; ; attempt++) {
		try {
			await engine.prepare();
			return;
		} catch (error) {
			if (attempt === 30) throw error;
			console.warn(`${engine.dialect} pas encore prêt (essai ${attempt}) : ${error instanceof Error ? error.message : error}`);
			await sleep(2000);
		}
	}
}

await Promise.all(Object.values(engines).map(prepare));

const service = createSandboxService({
	engines,
	registry: createSessionRegistry({
		maxSessions: config.maxSessions,
		idleTtlMs: config.idleTtlMs,
		now: Date.now,
		generateId: () => randomBytes(16).toString("base64url"),
	}),
	limits,
	cancelGraceMs: 2000,
});

// Rafale de 20 requêtes, puis une par seconde et par visiteur.
const rateLimiter = createRateLimiter({ capacity: 20, refillPerSecond: 1, now: Date.now });

const server = createHttpServer({
	service,
	limits,
	rateLimiter,
	publicDirectory: fileURLToPath(new URL("../public/", import.meta.url)),
	trustProxy: config.trustProxy,
	frameAncestors: config.frameAncestors,
	maxBodyBytes: limits.maxScriptBytes * 2,
});

const maintenance = setInterval(() => {
	rateLimiter.prune();
	service.reapExpired().catch((error) => console.error(error));
}, MAINTENANCE_INTERVAL_MS);

server.listen(config.port, () => console.log(`Sandbox SQL à l'écoute sur le port ${config.port}`));

async function shutdown() {
	clearInterval(maintenance);
	server.close();
	await service.shutdown();
	process.exit(0);
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
