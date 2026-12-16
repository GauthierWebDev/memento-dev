import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const sandboxDirectory = fileURLToPath(new URL("../../", import.meta.url));
const compose = ["compose", "-f", "compose.yaml", "-f", "compose.test.yaml"];
const environment = { ...process.env, POSTGRES_ADMIN_PASSWORD: "test", MARIADB_ADMIN_PASSWORD: "test" };

/** Démarre les vrais moteurs pour les tests d'intégration (configuration de production + ports locaux). */
export function setup() {
	execFileSync("docker", [...compose, "up", "-d", "--wait", "postgresql", "mariadb"], { cwd: sandboxDirectory, env: environment, stdio: "inherit" });
}

export function teardown() {
	// SANDBOX_KEEP_ENGINES=1 garde les moteurs allumés entre deux lancements, en développement.
	if (process.env.SANDBOX_KEEP_ENGINES === "1") return;
	execFileSync("docker", [...compose, "down", "--volumes"], { cwd: sandboxDirectory, env: environment, stdio: "inherit" });
}

export const TEST_ENGINES = {
	postgresql: { host: "127.0.0.1", port: 55432, adminUser: "postgres", adminPassword: "test" },
	mariadb: { host: "127.0.0.1", port: 53306, adminUser: "root", adminPassword: "test" },
} as const;
