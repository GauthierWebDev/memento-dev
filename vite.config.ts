import { fileURLToPath } from "node:url";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import vike from "vike/plugin";
import vikeSolid from "vike-solid/vite";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import { designTokens } from "./src/build/design-tokens/vite-plugin-design-tokens";
import { mdxOptions } from "./src/build/mdx/mdx-options";

export default defineConfig({
  plugins: [
    designTokens({
      source: "design/tokens.json",
      output: "src/ui/theme/tokens.generated.css",
    }),
    { enforce: "pre", ...mdx(mdxOptions) },
    imagetools(),
    tailwindcss(),
    vike(),
    vikeSolid({ extensions: [".mdx"] }),
  ],
  // Server dependencies are bundled: the production image needs no node_modules.
  ssr: {
    noExternal: true,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
