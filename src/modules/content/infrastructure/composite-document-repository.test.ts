import { describe, expect, test } from "vitest";
import type { Document } from "../domain/document";
import { CompositeDocumentRepository } from "./composite-document-repository";
import { InMemoryDocumentRepository } from "./in-memory-document-repository";

function documentAt(slug: string): Document<string> {
  return { slug, title: slug, description: "…", tags: [], headings: [], body: slug };
}

const site = new InMemoryDocumentRepository([documentAt(""), documentAt("docs/react")]);
const fixtures = new InMemoryDocumentRepository([documentAt("e2e/composants")]);

describe("CompositeDocumentRepository", () => {
  test("lists the documents of every repository", async () => {
    const repository = new CompositeDocumentRepository([site, fixtures]);

    expect((await repository.listMetadata()).map((metadata) => metadata.slug)).toEqual([
      "",
      "docs/react",
      "e2e/composants",
    ]);
  });

  test("finds a document in whichever repository holds it", async () => {
    const repository = new CompositeDocumentRepository([site, fixtures]);

    expect((await repository.findBySlug("e2e/composants"))?.body).toBe("e2e/composants");
    expect((await repository.findBySlug("docs/react"))?.body).toBe("docs/react");
  });

  test("returns undefined when no repository holds the slug", async () => {
    const repository = new CompositeDocumentRepository([site, fixtures]);

    expect(await repository.findBySlug("docs/vue")).toBeUndefined();
  });
});
