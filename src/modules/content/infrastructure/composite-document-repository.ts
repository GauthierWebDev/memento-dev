import type { DocumentRepository } from "../application/document-repository";
import type { Document, DocumentMetadata, DocumentSlug } from "../domain/document";

/** Serves the documents of several repositories as one. */
export class CompositeDocumentRepository<Body> implements DocumentRepository<Body> {
  constructor(private readonly repositories: readonly DocumentRepository<Body>[]) {}

  async listMetadata(): Promise<readonly DocumentMetadata[]> {
    const lists = await Promise.all(
      this.repositories.map((repository) => repository.listMetadata()),
    );
    return lists.flat();
  }

  async findBySlug(slug: DocumentSlug): Promise<Document<Body> | undefined> {
    for (const repository of this.repositories) {
      const document = await repository.findBySlug(slug);
      if (document) return document;
    }
    return undefined;
  }
}
