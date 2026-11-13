import { toUiLabel } from "./ui-label";

export interface NavigationItem {
  readonly label: string;
  readonly href: string;
  /** Pages of the item, the item page itself often coming first ("Introduction"). */
  readonly children: readonly NavigationItem[];
}

export interface NavigationSection {
  readonly label: string;
  readonly items: readonly NavigationItem[];
}

/** The site navigation, as written by the authors. */
export type Navigation = readonly NavigationSection[];

export interface CurrentNavigationItem {
  readonly label: string;
  readonly href: string;
  readonly isCurrent: boolean;
  /** Whether the current page is one of its children. */
  readonly isExpanded: boolean;
  readonly children: readonly CurrentNavigationItem[];
}

export interface CurrentNavigationSection {
  readonly label: string;
  readonly items: readonly CurrentNavigationItem[];
}

function normalize(urlPath: string): string {
  return urlPath.length > 1 ? urlPath.replace(/\/+$/, "") : urlPath;
}

function markItem(item: NavigationItem, currentPath: string): CurrentNavigationItem {
  const children = item.children.map((child) => markItem(child, currentPath));
  const isExpanded = children.some((child) => child.isCurrent || child.isExpanded);

  return {
    label: toUiLabel(item.label),
    href: item.href,
    // A parent whose first child is its own page is shown expanded rather than current.
    isCurrent: !isExpanded && normalize(item.href) === currentPath,
    isExpanded,
    children,
  };
}

/** The navigation as seen from a page: current item, expanded parents, interface labels. */
export function markCurrentPage(
  navigation: Navigation,
  urlPath: string,
): CurrentNavigationSection[] {
  const currentPath = normalize(urlPath);
  return navigation.map((section) => ({
    label: toUiLabel(section.label),
    items: section.items.map((item) => markItem(item, currentPath)),
  }));
}

function* hrefsOf(items: readonly NavigationItem[]): Generator<string> {
  for (const item of items) {
    yield item.href;
    yield* hrefsOf(item.children);
  }
}

/** Every page of the navigation once, in reading order (previous / next links). */
export function readingOrder(navigation: Navigation): string[] {
  return [...new Set(navigation.flatMap((section) => [...hrefsOf(section.items)]))];
}

/** Links of the navigation whose target page does not exist. */
export function findBrokenLinks(
  navigation: Navigation,
  existingUrlPaths: ReadonlySet<string>,
): string[] {
  return readingOrder(navigation).filter((href) => !existingUrlPaths.has(href));
}
