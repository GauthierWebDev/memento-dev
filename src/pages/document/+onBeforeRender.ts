import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { getDocumentPage } from "@/modules/content";

/**
 * Server-side only. The document page holds the MDX component, which cannot be
 * serialized: it is exposed as `pageContext.documentPage`, which is not part of
 * passToClient, rather than as `data`.
 */
export async function onBeforeRender(pageContext: PageContextServer) {
  const documentPage = await getDocumentPage(pageContext.urlPathname);
  if (!documentPage) throw render(404);
  return { pageContext: { documentPage } };
}
