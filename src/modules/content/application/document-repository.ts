import type { Document, DocumentMetadata, DocumentSlug } from "../domain/document";

/** Port giving access to the documents, whatever their storage. */
export interface DocumentRepository<Body> {
  /** Metadata of every document, without loading their bodies. */
  listMetadata(): Promise<readonly DocumentMetadata[]>;
  findBySlug(slug: DocumentSlug): Promise<Document<Body> | undefined>;
}
