import type { Site } from "./site";

export interface SitemapEntry {
  readonly urlPath: string;
  /** Last modification, written YYYY-MM-DD. */
  readonly updatedAt?: string | undefined;
}

const XML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => XML_ESCAPES[character] ?? character);
}

function absoluteUrl(site: Site, urlPath: string): string {
  return `${site.url}${urlPath}`;
}

/** sitemap.xml listing the pages for search engines. */
export function renderSitemap(site: Site, entries: readonly SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const lastModified = entry.updatedAt ? `<lastmod>${escapeXml(entry.updatedAt)}</lastmod>` : "";
    return `<url><loc>${escapeXml(absoluteUrl(site, entry.urlPath))}</loc>${lastModified}</url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/** robots.txt: every crawler is welcome and pointed to the sitemap. */
export function renderRobots(site: Site): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl(site, "/sitemap.xml")}\n`;
}
