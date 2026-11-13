/** Container of everything a page renders between the site header and footer. */
export const PAGE_ID = "page";
const SIDEBAR_SELECTOR = "#navigation";
/** Parts of a documentation page that change from one page to the next. */
const DOCUMENTATION_PARTS = ["#contenu", ".md-docs__toc"] as const;

/** Tags of the head that describe the page itself; the others (styles, theme, analytics…) stay. */
const PAGE_HEAD_TAGS = [
  "title",
  'meta[name="description"]',
  'link[rel="canonical"]',
  'meta[property^="og:"]',
  'meta[property^="article:"]',
  'meta[name^="twitter:"]',
  'script[type="application/ld+json"]',
].join(", ");

function required(root: ParentNode, selector: string): Element {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`The page has no "${selector}".`);
  return element;
}

function applyHead(current: Document, next: Document): void {
  for (const tag of current.head.querySelectorAll(PAGE_HEAD_TAGS)) tag.remove();
  current.head.append(...next.head.querySelectorAll(PAGE_HEAD_TAGS));
}

function isDocumentationPage(page: Document): boolean {
  return (
    page.querySelector(SIDEBAR_SELECTOR) !== null &&
    DOCUMENTATION_PARTS.every((selector) => page.querySelector(selector) !== null)
  );
}

/**
 * The sidebar element stays, so that its scroll position is kept: only its
 * links change (current page, expanded sections), within the same task as the
 * restoration of the scroll position, hence before any paint.
 */
function syncSidebar(current: Document, next: Document): void {
  const sidebar = required(current, SIDEBAR_SELECTOR) as HTMLElement;
  const { scrollTop } = sidebar;
  sidebar.replaceChildren(...required(next, SIDEBAR_SELECTOR).childNodes);
  sidebar.scrollTop = scrollTop;
  // On narrow screens the sidebar is a drawer: following one of its links closes it.
  if (sidebar.matches(":popover-open")) sidebar.hidePopover();
}

export interface ApplyPageOptions {
  /** Called with each part of the current page about to be removed, still in the document. */
  readonly beforeRemove?: ((part: Element) => void) | undefined;
}

function applyDocumentationParts(
  current: Document,
  next: Document,
  options: ApplyPageOptions,
): void {
  for (const selector of DOCUMENTATION_PARTS) {
    const part = required(current, selector);
    options.beforeRemove?.(part);
    part.replaceWith(required(next, selector));
  }
  syncSidebar(current, next);
}

function applyPageArea(current: Document, next: Document, options: ApplyPageOptions): void {
  const area = required(current, `#${PAGE_ID}`);
  options.beforeRemove?.(area);
  area.replaceChildren(...required(next, `#${PAGE_ID}`).childNodes);
}

/**
 * Renders, in the current document, the page fetched from the server: its
 * head metadata and what differs from the current page. The site header and
 * footer stay as they are, and so do their islands.
 */
export function applyPage(current: Document, next: Document, options: ApplyPageOptions = {}): void {
  const swapParts = isDocumentationPage(current) && isDocumentationPage(next);
  // Checked before any change: a page lacking a part throws and is left to a full load.
  if (!swapParts) required(next, `#${PAGE_ID}`);

  applyHead(current, next);
  if (swapParts) applyDocumentationParts(current, next, options);
  else applyPageArea(current, next, options);
}
