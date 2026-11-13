import rehypeShiki, { type RehypeShikiOptions } from "@shikijs/rehype";
import { transformerMetaHighlight } from "@shikijs/transformers";
import { type BundledLanguage, createCssVariablesTheme, type ShikiTransformer } from "shiki";

/**
 * Tokens are colored with `--shiki-*` custom properties, bound to the design
 * system `syn-*` tokens by the stylesheet: highlighting happens at build time
 * and follows the active theme without any client-side JavaScript.
 */
const designSystemTheme = createCssVariablesTheme({
  name: "memento-dev",
  variablePrefix: "--shiki-",
  fontStyle: true,
});

/**
 * Languages loaded upfront. Any other language bundled with Shiki is loaded on
 * demand; an unknown one fails the build.
 */
const LANGUAGES: BundledLanguage[] = [
  "bash",
  "css",
  "html",
  "javascript",
  "json",
  "jsx",
  "nginx",
  "php",
  "sql",
  "tsx",
  "typescript",
  "yaml",
];

const TITLE_META = /(?:^|\s)title="([^"]+)"/;
const LINE_NUMBERS_META = /(?:^|\s)showLineNumbers(?:\s|$)/;

/** Exposes the language and the optional `title="…"` and `showLineNumbers` meta on the <pre>. */
const transformerCodeMetadata: ShikiTransformer = {
  name: "memento:code-metadata",
  pre(element) {
    element.properties["data-language"] = this.options.lang;

    const meta = this.options.meta?.__raw ?? "";
    const title = TITLE_META.exec(meta)?.[1];
    if (title) element.properties["data-title"] = title;
    if (LINE_NUMBERS_META.test(meta)) element.properties["data-line-numbers"] = "";
  },
};

const options: RehypeShikiOptions = {
  theme: designSystemTheme,
  langs: LANGUAGES,
  defaultLanguage: "text",
  lazy: true,
  // Fail the build instead of silently leaving an unknown language uncolored.
  onError: (error) => {
    throw error;
  },
  transformers: [transformerCodeMetadata, transformerMetaHighlight()],
};

export const codeHighlightPlugin: [typeof rehypeShiki, RehypeShikiOptions] = [rehypeShiki, options];
