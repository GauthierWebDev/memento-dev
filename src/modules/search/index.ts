import { listDocumentTexts } from "@/modules/content";
import { createGetSearchIndex } from "./application/get-search-index";

/** Composition root of the search module. Server-side only. */
export const getSearchIndex = createGetSearchIndex({ listDocumentTexts });
