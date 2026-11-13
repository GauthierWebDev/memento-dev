/** A part of a document, from one heading to the next. */
export interface SearchSection {
  /** Anchor of the heading; empty for the text before the first heading. */
  readonly id: string;
  readonly heading: string | undefined;
  /** Plain text of the section (code excluded). */
  readonly text: string;
}

/** A document as indexed by the search. */
export interface SearchDocument {
  readonly url: string;
  readonly title: string;
  readonly sections: readonly SearchSection[];
}

export interface SearchResult {
  /** URL of the section (with its anchor) or of the document. */
  readonly url: string;
  readonly title: string;
  readonly heading: string | undefined;
  readonly excerpt: string;
}
