import type { DocumentRepository } from "../application/document-repository";
import type { Document, DocumentMetadata, DocumentSlug } from "../domain/document";

export class InMemoryDocumentRepository<Body> implements DocumentRepository<Body> {
  private readonly documentsBySlug: ReadonlyMap<DocumentSlug, Document<Body>>;

  constructor(documents: readonly Document<Body>[]) {
    this.documentsBySlug = new Map(documents.map((document) => [document.slug, document]));
  }

  async listMetadata(): Promise<readonly DocumentMetadata[]> {
    return [...this.documentsBySlug.values()].map(({ slug, title, description, tags }) => ({
      slug,
      title,
      description,
      tags,
    }));
  }

  async findBySlug(slug: DocumentSlug): Promise<Document<Body> | undefined> {
    return this.documentsBySlug.get(slug);
  }
}
