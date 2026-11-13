import type { Site } from "./site";

export interface PageDescription {
  readonly urlPath: string;
  /** Interface title, without emoji. */
  readonly title: string;
  readonly description: string;
  readonly image?: string | undefined;
  readonly updatedAt?: string | undefined;
  readonly breadcrumb: readonly { readonly label: string; readonly href: string }[];
}

export interface OpenGraph {
  readonly type: "website" | "article";
  readonly url: string;
  readonly siteName: string;
  readonly locale: string;
  readonly image: string;
  readonly modifiedTime?: string;
}

export type JsonLd = Readonly<Record<string, unknown>>;

export interface PageMetadata {
  readonly canonicalUrl: string;
  readonly openGraph: OpenGraph;
  readonly jsonLd: readonly JsonLd[];
}

const SCHEMA_CONTEXT = "https://schema.org";

function absoluteUrl(site: Site, path: string): string {
  return new URL(path, `${site.url}/`).toString();
}

function webSite(site: Site) {
  return { "@type": "WebSite", name: site.name, url: absoluteUrl(site, "/") };
}

function breadcrumbList(site: Site, page: PageDescription): JsonLd {
  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: page.breadcrumb.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: absoluteUrl(site, crumb.href),
    })),
  };
}

/** Canonical URL, Open Graph and structured data (JSON-LD) of a page. */
export function buildPageMetadata(site: Site, page: PageDescription): PageMetadata {
  const isHome = page.urlPath === "/";
  const canonicalUrl = absoluteUrl(site, page.urlPath);
  const image = absoluteUrl(site, page.image ?? site.defaultImage);
  const modifiedTime = page.updatedAt === undefined ? {} : { modifiedTime: page.updatedAt };

  const openGraph: OpenGraph = {
    type: isHome ? "website" : "article",
    url: canonicalUrl,
    siteName: site.name,
    locale: site.locale,
    image,
    ...(isHome ? {} : modifiedTime),
  };

  if (isHome) {
    return {
      canonicalUrl,
      openGraph,
      jsonLd: [{ "@context": SCHEMA_CONTEXT, ...webSite(site), inLanguage: site.language }],
    };
  }

  const article: JsonLd = {
    "@context": SCHEMA_CONTEXT,
    "@type": "TechArticle",
    headline: page.title,
    description: page.description,
    url: canonicalUrl,
    inLanguage: site.language,
    image,
    ...(page.updatedAt === undefined ? {} : { dateModified: page.updatedAt }),
    isPartOf: webSite(site),
  };

  return {
    canonicalUrl,
    openGraph,
    jsonLd: page.breadcrumb.length > 0 ? [article, breadcrumbList(site, page)] : [article],
  };
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so that the element cannot be closed. */
export function serializeJsonLd(data: JsonLd | readonly JsonLd[]): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
