import { defineConfig, devices } from "@playwright/test";

const PORT = 3198;

// L'interface contre la vraie API, branchée sur les moteurs de test (compose.test.yaml).
export default defineConfig({
	testDir: "e2e",
	forbidOnly: Boolean(process.env.CI),
	use: { baseURL: `http://127.0.0.1:${PORT}` },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "node e2e/serve-with-engines.ts",
		url: `http://127.0.0.1:${PORT}/api/health`,
		reuseExistingServer: false,
		// Démarrage des moteurs compris ; SIGTERM laisse le temps de les arrêter.
		timeout: 180_000,
		gracefulShutdown: { signal: "SIGTERM", timeout: 30_000 },
		env: {
			PORT: String(PORT),
			POSTGRES_HOST: "127.0.0.1",
			POSTGRES_PORT: "55432",
			POSTGRES_ADMIN_PASSWORD: "test",
			MARIADB_HOST: "127.0.0.1",
			MARIADB_PORT: "53306",
			MARIADB_ADMIN_PASSWORD: "test",
		},
	},
});
