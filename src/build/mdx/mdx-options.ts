import type { CompileOptions } from "@mdx-js/mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { recmaSolidDynamic } from "./recma-solid-dynamic";
import { codeHighlightPlugin } from "./rehype-code-highlight";
import { rehypeHeadings } from "./rehype-headings";

/**
 * MDX compilation for Solid: JSX is kept for vite-plugin-solid, and attributes and
 * inline styles keep their HTML and CSS spelling (Solid does not use React's
 * `className`/`tabIndex`/`backgroundColor` conventions).
 */
export const mdxOptions = {
  jsx: true,
  jsxImportSource: "solid-js",
  elementAttributeNameCase: "html",
  stylePropertyNameCase: "css",
  remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }]],
  rehypePlugins: [rehypeHeadings, codeHighlightPlugin],
  recmaPlugins: [recmaSolidDynamic],
} satisfies CompileOptions;
