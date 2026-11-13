import type { SearchDocument, SearchSection } from "../domain/search-document";

/** Port: the plain text of the documents to index. */
export type ListIndexableTexts = () => Promise<
  readonly {
    readonly urlPath: string;
    readonly title: string;
    readonly sections: readonly SearchSection[];
  }[]
>;

export type GetSearchIndex = () => Promise<readonly SearchDocument[]>;

/** Builds the search index once: the content does not change while the server runs. */
export function createGetSearchIndex(dependencies: {
  listDocumentTexts: ListIndexableTexts;
}): GetSearchIndex {
  let index: Promise<readonly SearchDocument[]> | undefined;

  return () => {
    index ??= dependencies
      .listDocumentTexts()
      .then((texts) =>
        texts.map(({ urlPath, title, sections }) => ({ url: urlPath, title, sections })),
      );
    return index;
  };
}
