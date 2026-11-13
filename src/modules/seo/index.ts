import { listDocumentPages } from "@/modules/content";
import { MEMENTO_DEV } from "./domain/site";
import { renderRobots, renderSitemap } from "./domain/sitemap";

/** Composition root of the SEO module. Server-side only. */
export async function getSitemapXml(): Promise<string> {
  return renderSitemap(MEMENTO_DEV, await listDocumentPages());
}

export function getRobotsTxt(): string {
  return renderRobots(MEMENTO_DEV);
}

export { buildPageMetadata, type PageMetadata, serializeJsonLd } from "./domain/page-metadata";
export { MEMENTO_DEV } from "./domain/site";
