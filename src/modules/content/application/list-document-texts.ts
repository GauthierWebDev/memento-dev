import type { TextSection } from "../domain/document";
import { slugToUrlPath } from "../domain/document-slug";
import { toUiLabel } from "../domain/ui-label";
import type { DocumentRepository } from "./document-repository";

export interface DocumentText {
  readonly urlPath: string;
  /** Interface title, without emoji. */
  readonly title: string;
  readonly sections: readonly TextSection[];
}

export type ListDocumentTexts = () => Promise<DocumentText[]>;

/** The plain text of every document, without emoji like the rest of the interface, for the search index. */
export function createListDocumentTexts<Body>(dependencies: {
  repository: DocumentRepository<Body>;
}): ListDocumentTexts {
  return async () => {
    const documents = await dependencies.repository.listMetadata();
    const texts = await Promise.all(
      documents.map(async (metadata) => {
        const document = await dependencies.repository.findBySlug(metadata.slug);
        return {
          urlPath: slugToUrlPath(metadata.slug),
          title: toUiLabel(metadata.title),
          sections: (document?.textSections ?? []).map((section) => ({
            id: section.id,
            heading: section.heading === undefined ? undefined : toUiLabel(section.heading),
            text: toUiLabel(section.text),
          })),
        };
      }),
    );
    return texts;
  };
}
