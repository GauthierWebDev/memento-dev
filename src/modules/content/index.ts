import { createGetDocumentPage } from "./application/get-document-page";
import { createListDocumentUrls } from "./application/list-document-urls";
import { createContentRepository } from "./infrastructure/content-sources";

/** Composition root of the content module. Server-side only. */
const repository = createContentRepository();

export const getDocumentPage = createGetDocumentPage({ repository });
export const listDocumentUrls = createListDocumentUrls({ repository });

export type { DocumentPage } from "./application/get-document-page";
export type { TableOfContentsEntry } from "./domain/table-of-contents";
export type { DocumentBody } from "./infrastructure/content-sources";
