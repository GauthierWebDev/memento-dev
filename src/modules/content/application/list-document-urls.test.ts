import { expect, test } from "vitest";
import { InMemoryDocumentRepository } from "../infrastructure/in-memory-document-repository";
import { createListDocumentUrls } from "./list-document-urls";

test("lists the URL path of every document", async () => {
  const listDocumentUrls = createListDocumentUrls({
    repository: new InMemoryDocumentRepository([
      { slug: "", title: "Accueil", description: "…", tags: [], headings: [], body: null },
      { slug: "docs/react", title: "React", description: "…", tags: [], headings: [], body: null },
    ]),
  });

  expect(await listDocumentUrls()).toEqual(["/", "/docs/react"]);
});
