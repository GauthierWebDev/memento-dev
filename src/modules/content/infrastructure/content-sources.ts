import type { Component } from "solid-js";
import siteNavigation from "../../../../content/navigation.json";
import type { DocumentRepository } from "../application/document-repository";
import type { NavigationRepository } from "../application/navigation-repository";
import { CompositeDocumentRepository } from "./composite-document-repository";
import { JsonNavigationRepository } from "./json-navigation-repository";
import { MdxDocumentRepository, type MdxModule } from "./mdx-document-repository";

/** Compiled MDX content; `components` maps elements and author components to the UI. */
export type DocumentBody = Component<{ components?: Readonly<Record<string, unknown>> }>;

function siteDocuments(): DocumentRepository<DocumentBody> {
  return new MdxDocumentRepository<DocumentBody>({
    contentRoot: "/content",
    frontmatters: import.meta.glob("/content/**/index.mdx", { import: "frontmatter", eager: true }),
    loaders: import.meta.glob<MdxModule<DocumentBody>>("/content/**/index.mdx"),
  });
}

/** Documents exercising every component, served by the end-to-end test build only. */
function fixtureDocuments(): DocumentRepository<DocumentBody> {
  return new MdxDocumentRepository<DocumentBody>({
    contentRoot: "/tests/e2e/fixtures/content",
    frontmatters: import.meta.glob("/tests/e2e/fixtures/content/**/index.mdx", {
      import: "frontmatter",
      eager: true,
    }),
    loaders: import.meta.glob<MdxModule<DocumentBody>>("/tests/e2e/fixtures/content/**/index.mdx"),
  });
}

/** Wires the MDX files of `content/`, through Vite's import.meta.glob. */
export function createContentRepository(): DocumentRepository<DocumentBody> {
  // Statically replaced by Vite: the fixtures are absent from the production bundle.
  if (import.meta.env.VITE_E2E_FIXTURES === "true") {
    return new CompositeDocumentRepository([siteDocuments(), fixtureDocuments()]);
  }
  return siteDocuments();
}

/** Wires content/navigation.json, followed by the fixture navigation in the end-to-end build. */
export function createNavigationRepository(): NavigationRepository {
  if (import.meta.env.VITE_E2E_FIXTURES === "true") {
    const fixtureNavigation = import.meta.glob("/tests/e2e/fixtures/navigation.json", {
      import: "default",
      eager: true,
    });
    return new JsonNavigationRepository(
      "navigation.json",
      siteNavigation,
      ...Object.values(fixtureNavigation),
    );
  }
  return new JsonNavigationRepository("content/navigation.json", siteNavigation);
}
