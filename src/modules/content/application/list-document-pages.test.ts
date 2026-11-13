import { expect, test } from "vitest";
import { InMemoryDocumentRepository } from "../infrastructure/in-memory-document-repository";
import { createListDocumentPages } from "./list-document-pages";

test("lists the URL path and update date of every document", async () => {
  const listDocumentPages = createListDocumentPages({
    repository: new InMemoryDocumentRepository([
      { slug: "", title: "Accueil", description: "…", tags: [], headings: [], body: null },
      {
        slug: "docs/react",
        title: "React",
        description: "…",
        tags: [],
        updatedAt: "2026-11-13",
        headings: [],
        body: null,
      },
    ]),
  });

  expect(await listDocumentPages()).toEqual([
    { urlPath: "/", updatedAt: undefined },
    { urlPath: "/docs/react", updatedAt: "2026-11-13" },
  ]);
});
