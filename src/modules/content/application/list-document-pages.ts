import { slugToUrlPath } from "../domain/document-slug";
import type { DocumentRepository } from "./document-repository";

export interface DocumentPageSummary {
  readonly urlPath: string;
  readonly updatedAt: string | undefined;
}

export type ListDocumentPages = () => Promise<DocumentPageSummary[]>;

export function createListDocumentPages<Body>(dependencies: {
  repository: DocumentRepository<Body>;
}): ListDocumentPages {
  return async () => {
    const documents = await dependencies.repository.listMetadata();
    return documents.map((document) => ({
      urlPath: slugToUrlPath(document.slug),
      updatedAt: document.updatedAt,
    }));
  };
}
