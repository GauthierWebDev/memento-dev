import type { PageContext } from "vike/types";
import type { DocumentBody, DocumentPage } from "@/modules/content";

export type DocumentPageContext = PageContext & { documentPage: DocumentPage<DocumentBody> };
