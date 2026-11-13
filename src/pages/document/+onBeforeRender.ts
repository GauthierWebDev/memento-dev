import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { getDocumentPage, getPageNavigation } from "@/modules/content";

/**
 * Server-side only. The document page holds the MDX component, which cannot be
 * serialized: it is exposed on pageContext, outside of passToClient, rather than
 * as `data`.
 */
export async function onBeforeRender(pageContext: PageContextServer) {
  const [documentPage, pageNavigation] = await Promise.all([
    getDocumentPage(pageContext.urlPathname),
    getPageNavigation(pageContext.urlPathname),
  ]);
  if (!documentPage) throw render(404);
  return { pageContext: { documentPage, pageNavigation } };
}
