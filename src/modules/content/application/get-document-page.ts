import type { Document } from "../domain/document";
import { urlPathToSlug } from "../domain/document-slug";
import { buildTableOfContents, type TableOfContentsEntry } from "../domain/table-of-contents";
import { toUiLabel } from "../domain/ui-label";
import type { DocumentRepository } from "./document-repository";

export interface DocumentPage<Body> {
  readonly document: Document<Body>;
  /** Title shown by the interface (tab, navigation), without emoji. */
  readonly title: string;
  readonly tableOfContents: readonly TableOfContentsEntry[];
}

export type GetDocumentPage<Body> = (urlPath: string) => Promise<DocumentPage<Body> | undefined>;

export function createGetDocumentPage<Body>(dependencies: {
  repository: DocumentRepository<Body>;
}): GetDocumentPage<Body> {
  return async (urlPath) => {
    const document = await dependencies.repository.findBySlug(urlPathToSlug(urlPath));
    if (!document) return undefined;

    return {
      document,
      title: toUiLabel(document.title),
      tableOfContents: buildTableOfContents(document.headings),
    };
  };
}
