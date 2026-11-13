import { fileURLToPath } from "node:url";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import vike from "vike/plugin";
import vikeSolid from "vike-solid/vite";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import { designTokens } from "./src/build/design-tokens/vite-plugin-design-tokens";
import { fontSubsets } from "./src/build/fonts/vite-plugin-font-subsets";
import { mdxOptions } from "./src/build/mdx/mdx-options";

export default defineConfig(({ command }) => ({
  plugins: [
    designTokens({
      source: "design/tokens.json",
      output: "src/ui/theme/tokens.generated.css",
    }),
    fontSubsets({
      fontsDir: "public/fonts",
      subsetDir: "public/fonts/subset",
      cssOutput: "src/ui/theme/fonts.generated.css",
    }),
    { enforce: "pre", ...mdx(mdxOptions) },
    imagetools(),
    tailwindcss(),
    vike(),
    vikeSolid({ extensions: [".mdx"] }),
  ],
  // Server dependencies are bundled in the production build, so that the image needs
  // no node_modules. Not in development: Vite would run CommonJS dependencies (such
  // as isbot-fast) as ES modules and fail.
  ssr: command === "build" ? { noExternal: true } : {},
  // Discovered late in development (by the islands), these would trigger a second
  // dependency optimization and load a second copy of Solid.
  optimizeDeps: {
    include: ["solid-js/web", "solid-js/store"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
}));
