import { describe, expect, test } from "vitest";
import type { Document } from "../domain/document";
import { InMemoryDocumentRepository } from "./in-memory-document-repository";

const home: Document<string> = {
  slug: "",
  title: "Accueil",
  description: "Page d'accueil.",
  tags: [],
  headings: [],
  body: "<p>Bienvenue</p>",
};

describe("InMemoryDocumentRepository", () => {
  test("lists the metadata without the bodies nor the headings", async () => {
    const repository = new InMemoryDocumentRepository([home]);

    expect(await repository.listMetadata()).toEqual([
      { slug: "", title: "Accueil", description: "Page d'accueil.", tags: [] },
    ]);
  });

  test("finds a document by its slug", async () => {
    const repository = new InMemoryDocumentRepository([home]);

    expect(await repository.findBySlug("")).toBe(home);
  });

  test("returns undefined for an unknown slug", async () => {
    const repository = new InMemoryDocumentRepository([home]);

    expect(await repository.findBySlug("missing")).toBeUndefined();
  });
});
