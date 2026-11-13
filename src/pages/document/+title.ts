import type { DocumentPageContext } from "./document-page-context";

export default (pageContext: DocumentPageContext) =>
  `${pageContext.documentPage.title} · Memento Dev`;
