import { describe, expect, test } from "vitest";
import type { Document } from "../domain/document";
import type { Navigation } from "../domain/navigation";
import { InMemoryDocumentRepository } from "../infrastructure/in-memory-document-repository";
import { InMemoryNavigationRepository } from "../infrastructure/in-memory-navigation-repository";
import { createGetPageNavigation } from "./get-page-navigation";

function documentAt(slug: string, title: string): Document<null> {
  return { slug, title, description: "…", tags: [], headings: [], body: null };
}

const documents = new InMemoryDocumentRepository([
  documentAt("", "Synthèses et ressources pour développeurs"),
  documentAt("docs", "Documentations du Memento"),
  documentAt("docs/react", "Introduction à React"),
  documentAt("docs/react/hooks", "Les hooks de React"),
]);

const navigation: Navigation = [
  { label: "Préambule", items: [{ label: "Memento Dev", href: "/", children: [] }] },
  {
    label: "Front-end",
    items: [
      {
        label: "React",
        href: "/docs/react",
        children: [
          { label: "Introduction", href: "/docs/react", children: [] },
          { label: "Hooks", href: "/docs/react/hooks", children: [] },
        ],
      },
    ],
  },
];

function getPageNavigationWith(siteNavigation: Navigation) {
  return createGetPageNavigation({
    documentRepository: documents,
    navigationRepository: new InMemoryNavigationRepository(siteNavigation),
  });
}

describe("getPageNavigation", () => {
  test("marks the current page in the navigation", async () => {
    const { sections } = await getPageNavigationWith(navigation)("/docs/react/hooks");

    expect(sections[1]?.items[0]?.children[1]?.isCurrent).toBe(true);
  });

  test("names breadcrumb levels after the navigation, else after the documents", async () => {
    const { breadcrumb } = await getPageNavigationWith(navigation)("/docs/react/hooks");

    expect(breadcrumb).toEqual([
      { label: "Accueil", href: "/" },
      { label: "Documentations du Memento", href: "/docs" },
      { label: "React", href: "/docs/react" },
      { label: "Hooks", href: "/docs/react/hooks" },
    ]);
  });

  test("links to the previous and next pages in reading order", async () => {
    const { previous, next } = await getPageNavigationWith(navigation)("/docs/react");

    expect(previous).toEqual({ label: "Memento Dev", href: "/" });
    expect(next).toEqual({ label: "Hooks", href: "/docs/react/hooks" });
  });

  test("has no previous page at the start nor next page at the end", async () => {
    const getPageNavigation = getPageNavigationWith(navigation);

    expect((await getPageNavigation("/")).previous).toBeUndefined();
    expect((await getPageNavigation("/docs/react/hooks")).next).toBeUndefined();
  });

  test("has no previous nor next page for a page outside of the navigation", async () => {
    const { previous, next } = await getPageNavigationWith(navigation)("/docs");

    expect(previous).toBeUndefined();
    expect(next).toBeUndefined();
  });

  test("rejects a navigation linking to a missing page", async () => {
    const broken: Navigation = [
      { label: "Front-end", items: [{ label: "Vue", href: "/docs/vue", children: [] }] },
    ];

    await expect(getPageNavigationWith(broken)("/")).rejects.toThrow(
      "The navigation links to missing pages: /docs/vue",
    );
  });
});
