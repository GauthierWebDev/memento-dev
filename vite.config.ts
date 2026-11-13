import { fileURLToPath } from "node:url";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import vike from "vike/plugin";
import vikeSolid from "vike-solid/vite";
import { defineConfig } from "vite";
import { designTokens } from "./src/build/design-tokens/vite-plugin-design-tokens";
import { recmaSolidDynamic } from "./src/build/mdx/recma-solid-dynamic";
import { rehypeHeadings } from "./src/build/mdx/rehype-headings";

export default defineConfig({
  plugins: [
    designTokens({
      source: "design/tokens.json",
      output: "src/ui/theme/tokens.generated.css",
    }),
    {
      enforce: "pre",
      ...mdx({
        jsx: true,
        jsxImportSource: "solid-js",
        providerImportSource: undefined,
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }]],
        rehypePlugins: [rehypeHeadings],
        recmaPlugins: [recmaSolidDynamic],
      }),
    },
    tailwindcss(),
    vike(),
    vikeSolid({ extensions: [".mdx"] }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
