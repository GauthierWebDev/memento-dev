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

/** A document whose renderable body is left to the adapter (a component, a string…). */
export interface Document<Body> extends DocumentMetadata {
  readonly headings: readonly Heading[];
  readonly body: Body;
}
