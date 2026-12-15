import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
	testDir: "e2e",
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	use: { baseURL: "http://localhost:4321" },
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: "pnpm preview",
		url: "http://localhost:4321",
		reuseExistingServer: !process.env.CI,
	},
});
