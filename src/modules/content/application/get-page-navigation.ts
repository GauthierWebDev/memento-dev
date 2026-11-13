import { buildBreadcrumb, type Crumb } from "../domain/breadcrumb";
import { slugToUrlPath } from "../domain/document-slug";
import {
  type CurrentNavigationSection,
  findBrokenLinks,
  markCurrentPage,
  type Navigation,
  type NavigationItem,
  readingOrder,
} from "../domain/navigation";
import { toUiLabel } from "../domain/ui-label";
import type { DocumentRepository } from "./document-repository";
import type { NavigationRepository } from "./navigation-repository";

export interface PageLink {
  readonly label: string;
  readonly href: string;
}

export interface PageNavigation {
  readonly sections: readonly CurrentNavigationSection[];
  readonly breadcrumb: readonly Crumb[];
  readonly previous?: PageLink;
  readonly next?: PageLink;
}

export type GetPageNavigation = (urlPath: string) => Promise<PageNavigation>;

interface SiteMap {
  readonly navigation: Navigation;
  readonly order: readonly string[];
  readonly navigationLabels: ReadonlyMap<string, string>;
  readonly documentTitles: ReadonlyMap<string, string>;
}

function collectLabels(items: readonly NavigationItem[], labels: Map<string, string>): void {
  for (const item of items) {
    // The first label wins: "React" rather than its "Introduction" child sharing the same page.
    if (!labels.has(item.href)) labels.set(item.href, toUiLabel(item.label));
    collectLabels(item.children, labels);
  }
}

async function loadSiteMap(dependencies: {
  documentRepository: DocumentRepository<unknown>;
  navigationRepository: NavigationRepository;
}): Promise<SiteMap> {
  const [navigation, documents] = await Promise.all([
    dependencies.navigationRepository.load(),
    dependencies.documentRepository.listMetadata(),
  ]);

  const documentTitles = new Map(
    documents.map((document) => [slugToUrlPath(document.slug), document.title]),
  );
  const brokenLinks = findBrokenLinks(navigation, new Set(documentTitles.keys()));
  if (brokenLinks.length > 0) {
    throw new Error(`The navigation links to missing pages: ${brokenLinks.join(", ")}`);
  }

  const navigationLabels = new Map<string, string>();
  for (const section of navigation) collectLabels(section.items, navigationLabels);

  return { navigation, order: readingOrder(navigation), navigationLabels, documentTitles };
}

export function createGetPageNavigation(dependencies: {
  documentRepository: DocumentRepository<unknown>;
  navigationRepository: NavigationRepository;
}): GetPageNavigation {
  let siteMap: Promise<SiteMap> | undefined;

  return async (urlPath) => {
    siteMap ??= loadSiteMap(dependencies);
    const { navigation, order, navigationLabels, documentTitles } = await siteMap;

    const currentPath = urlPath.length > 1 ? urlPath.replace(/\/+$/, "") : urlPath;
    const linkTo = (href: string): PageLink => ({
      label: navigationLabels.get(href) ?? href,
      href,
    });
    const position = order.indexOf(currentPath);
    const previousHref = position > 0 ? order[position - 1] : undefined;
    const nextHref = position >= 0 ? order[position + 1] : undefined;

    return {
      sections: markCurrentPage(navigation, currentPath),
      breadcrumb: buildBreadcrumb(
        currentPath,
        (path) => navigationLabels.get(path) ?? documentTitles.get(path),
      ),
      ...(previousHref === undefined ? {} : { previous: linkTo(previousHref) }),
      ...(nextHref === undefined ? {} : { next: linkTo(nextHref) }),
    };
  };
}
