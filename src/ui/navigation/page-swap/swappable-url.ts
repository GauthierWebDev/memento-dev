/** Files and data served next to the pages: the browser opens them itself. */
const FILE_PATH = /^\/downloads\/|\.[a-z0-9]+$/i;

function hasModifier(event: MouseEvent): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/**
 * URL of the page a link leads to, when the page-swap router can render it: a
 * page of the site other than the current one. Anything else (other site,
 * file, anchor of the current page, new tab…) is left to the browser.
 */
export function swappableLinkUrl(anchor: HTMLAnchorElement, current: URL): URL | undefined {
  if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download"))
    return undefined;
  if (anchor.hasAttribute("data-no-swap")) return undefined;

  const href = anchor.getAttribute("href");
  if (href === null) return undefined;
  const url = new URL(href, current);
  if (url.origin !== current.origin || FILE_PATH.test(url.pathname)) return undefined;

  const isSamePage = url.pathname === current.pathname && url.search === current.search;
  if (isSamePage && url.hash) return undefined;

  return url;
}

/** URL of the page a click leads to, when it is a plain click on a swappable link. */
export function swappableUrl(
  event: MouseEvent,
  anchor: HTMLAnchorElement,
  current: URL,
): URL | undefined {
  if (event.defaultPrevented || hasModifier(event)) return undefined;
  return swappableLinkUrl(anchor, current);
}
