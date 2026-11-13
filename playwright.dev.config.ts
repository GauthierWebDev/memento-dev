import { defineConfig, devices } from "@playwright/test";

const PORT = 5174;

/** Smoke test of the development server, which the production build does not cover. */
export default defineConfig({
  testDir: "./tests/dev",
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, ...devices["Desktop Chrome"] },
  webServer: {
    command: `pnpm dev --port ${PORT} --strictPort`,
    // A Hono route: the server is up even when rendering pages fails, so tests report it.
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
