import { fileURLToPath } from "node:url";
import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        plugins: [solid()],
        resolve: { alias, conditions: ["development", "browser"] },
        test: {
          name: "component",
          environment: "happy-dom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./tests/setup/component.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/pages/**/+*.{ts,tsx}"],
    },
  },
});
