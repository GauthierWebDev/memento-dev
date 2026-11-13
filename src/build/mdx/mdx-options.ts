import type { CompileOptions } from "@mdx-js/mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { CONTENT_IMAGE_WIDTHS } from "../../ui/content/content-image-sizes";
import { recmaSolidDynamic } from "./recma-solid-dynamic";
import { codeHighlightPlugin } from "./rehype-code-highlight";
import { rehypeContentImages } from "./rehype-content-images";
import { rehypeHeadings } from "./rehype-headings";
import { rehypeTextSections } from "./rehype-text-sections";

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
  remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }], remarkGfm],
  rehypePlugins: [
    rehypeHeadings,
    rehypeTextSections,
    codeHighlightPlugin,
    [
      rehypeContentImages,
      {
        widths: CONTENT_IMAGE_WIDTHS,
        component: { name: "ContentImage", source: "@/ui/content/ContentImage" },
      },
    ],
  ],
  recmaPlugins: [recmaSolidDynamic],
} satisfies CompileOptions;
