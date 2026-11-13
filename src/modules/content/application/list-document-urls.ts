import { slugToUrlPath } from "../domain/document-slug";
import type { DocumentRepository } from "./document-repository";

export type ListDocumentUrls = () => Promise<string[]>;

export function createListDocumentUrls<Body>(dependencies: {
  repository: DocumentRepository<Body>;
}): ListDocumentUrls {
  return async () => {
    const documents = await dependencies.repository.listMetadata();
    return documents.map((document) => slugToUrlPath(document.slug));
  };
}
