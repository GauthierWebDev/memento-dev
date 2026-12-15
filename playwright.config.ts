import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "e2e",
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	use: { baseURL: "http://localhost:4329" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm preview --port 4329 --ignore-lock",
		url: "http://localhost:4329",
		reuseExistingServer: false,
	},
});
