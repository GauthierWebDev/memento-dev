import type { Component } from "solid-js";
import { MdxDocumentRepository, type MdxModule } from "./mdx-document-repository";

export type DocumentBody = Component;

/** Wires the MDX files of the `content/` folder, through Vite's import.meta.glob. */
export function createContentRepository(): MdxDocumentRepository<DocumentBody> {
  return new MdxDocumentRepository<DocumentBody>({
    contentRoot: "/content",
    frontmatters: import.meta.glob("/content/**/index.mdx", { import: "frontmatter", eager: true }),
    loaders: import.meta.glob<MdxModule<DocumentBody>>("/content/**/index.mdx"),
  });
}
