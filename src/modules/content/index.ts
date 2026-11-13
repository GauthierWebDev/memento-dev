import { createGetDocumentPage } from "./application/get-document-page";
import { createGetPageNavigation } from "./application/get-page-navigation";
import { createListDocumentPages } from "./application/list-document-pages";
import { createListDocumentTexts } from "./application/list-document-texts";
import { createListDocumentUrls } from "./application/list-document-urls";
import {
  createContentRepository,
  createNavigationRepository,
} from "./infrastructure/content-sources";

/** Composition root of the content module. Server-side only. */
const repository = createContentRepository();

export const getDocumentPage = createGetDocumentPage({ repository });
export const listDocumentUrls = createListDocumentUrls({ repository });
export const listDocumentPages = createListDocumentPages({ repository });
export const listDocumentTexts = createListDocumentTexts({ repository });
export const getPageNavigation = createGetPageNavigation({
  documentRepository: repository,
  navigationRepository: createNavigationRepository(),
});

export type { DocumentPage } from "./application/get-document-page";
export type { PageLink, PageNavigation } from "./application/get-page-navigation";
export type { Crumb } from "./domain/breadcrumb";
export type { CurrentNavigationItem, CurrentNavigationSection } from "./domain/navigation";
export type { TableOfContentsEntry } from "./domain/table-of-contents";
export type { DocumentBody } from "./infrastructure/content-sources";
