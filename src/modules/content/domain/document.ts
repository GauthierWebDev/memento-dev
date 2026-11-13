/**
 * Identifies a document by its path inside the content tree, without leading or
 * trailing slash. The home page is the empty slug.
 */
export type DocumentSlug = string;

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface Heading {
  readonly id: string;
  readonly text: string;
  readonly level: HeadingLevel;
}

export interface DocumentMetadata {
  readonly slug: DocumentSlug;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
  /** Last significant update, written YYYY-MM-DD. */
  readonly updatedAt?: string | undefined;
  /** Sharing image, as a path of the public folder. */
  readonly image?: string | undefined;
}

/** Plain text of a document part, from one level-two or level-three heading to the next. */
export interface TextSection {
  /** Anchor of the heading; empty for the text before the first heading. */
  readonly id: string;
  readonly heading: string | undefined;
  readonly text: string;
}

/** A document whose renderable body is left to the adapter (a component, a string…). */
export interface Document<Body> extends DocumentMetadata {
  readonly headings: readonly Heading[];
  /** Plain text split by section, for the search; absent when the source cannot provide it. */
  readonly textSections?: readonly TextSection[];
  readonly body: Body;
}
