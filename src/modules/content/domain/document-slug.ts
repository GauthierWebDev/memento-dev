import type { DocumentSlug } from "./document";

export function slugToUrlPath(slug: DocumentSlug): string {
  return `/${slug}`;
}

export function urlPathToSlug(urlPath: string): DocumentSlug {
  return urlPath.replace(/^\/+|\/+$/g, "");
}
