import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vike from "vike/plugin";
import vikeSolid from "vike-solid/vite";
import { defineConfig } from "vite";
import { designTokens } from "./src/build/design-tokens/vite-plugin-design-tokens";

export default defineConfig({
  plugins: [
    designTokens({
      source: "design/tokens.json",
      output: "src/ui/theme/tokens.generated.css",
    }),
    tailwindcss(),
    vike(),
    vikeSolid(),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
