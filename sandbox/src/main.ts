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
const ENGINE_CHECK_INTERVAL_MS = 5_000;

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

// Un moteur relancé par Docker repart d'un tmpfs vide : modèle, bases et comptes des sessions ont disparu.
// L'API s'arrête alors en erreur ; Docker la relance, elle se prépare de nouveau et repart sans sessions.
let engineCheck: NodeJS.Timeout;
async function checkEngines() {
	for (const engine of Object.values(engines)) {
		// Un moteur injoignable (en plein redémarrage) ne tranche rien : on attend qu'il réponde.
		if (await engine.isPrepared().catch(() => true)) continue;
		console.error(`${engine.dialect} a redémarré sans ses données : l'API redémarre pour tout recréer.`);
		process.exit(1);
	}
	engineCheck = setTimeout(checkEngines, ENGINE_CHECK_INTERVAL_MS);
}
engineCheck = setTimeout(checkEngines, ENGINE_CHECK_INTERVAL_MS);

server.listen(config.port, () => console.log(`Sandbox SQL à l'écoute sur le port ${config.port}`));

async function shutdown() {
	clearInterval(maintenance);
	clearTimeout(engineCheck);
	server.close();
	await service.shutdown();
	process.exit(0);
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
