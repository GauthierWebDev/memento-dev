import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		projects: [
			{ test: { name: "unit", include: ["src/**/*.test.ts"], exclude: ["src/**/*.integration.test.ts"] } },
			// Contre de vrais moteurs dans Docker : plus lents, lancés à part.
			{ test: { name: "integration", include: ["src/**/*.integration.test.ts"], globalSetup: ["src/test/engines-setup.ts"], testTimeout: 30_000, hookTimeout: 120_000, fileParallelism: false } },
		],
	},
});
