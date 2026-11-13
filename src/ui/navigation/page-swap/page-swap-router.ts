import { applyPage } from "./apply-page";
import { swappableLinkUrl, swappableUrl } from "./swappable-url";

/** HTML of a page as served, with its final URL (after redirections). */
export interface FetchedPage {
  readonly url: URL;
  readonly html: string;
}

export interface PageSwapRouterOptions {
  readonly fetchPage: (url: URL) => Promise<FetchedPage>;
  /** Loads the page the browser's way, when it cannot be swapped. */
  readonly fallback: (url: URL) => void;
  /** Called with each part of the page about to be replaced (to release its islands). */
  readonly onLeave?: (part: Element) => void;
  /** Called once the new page is in place (to mount its islands). */
  readonly onEnter?: () => void;
}

export interface PageSwapRouter {
  start(): void;
  stop(): void;
  /** Renders a page of the site, as if a link to it had been followed. */
  navigate(url: string | URL): Promise<void>;
}

const MAIN_CONTENT_ID = "contenu";
/** Pages kept after a prefetch or a visit: the site is static, they never get stale. */
const CACHED_PAGES = 30;
/** Delay before the scroll position is saved in the history entry (Safari limits its updates). */
const SCROLL_SAVE_DELAY = 150;

interface HistoryEntryState {
  readonly scrollY?: number;
}

const pageKey = (url: URL) => url.pathname + url.search;

function anchorOf(target: EventTarget | null): HTMLAnchorElement | undefined {
  if (!(target instanceof Element)) return undefined;
  return target.closest<HTMLAnchorElement>("a[href]") ?? undefined;
}

function scrollToHash(hash: string): boolean {
  const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  target?.scrollIntoView();
  return target !== null;
}

/**
 * Navigation between the pages of the site without loading a new document:
 * the HTML of the next page is fetched (ahead of time when its link is
 * hovered) and only what differs is swapped in (see applyPage). Whatever
 * cannot be swapped is loaded the browser's way.
 */
export function createPageSwapRouter(options: PageSwapRouterOptions): PageSwapRouter {
  const cache = new Map<string, Promise<FetchedPage>>();
  let currentKey = pageKey(new URL(location.href));
  let latestNavigation = 0;
  let scrollSaveTimer: ReturnType<typeof setTimeout> | undefined;

  function fetchCached(url: URL): Promise<FetchedPage> {
    const key = pageKey(url);
    const cached = cache.get(key);
    if (cached) return cached;

    const page = options.fetchPage(url);
    cache.set(key, page);
    page.catch(() => cache.delete(key));
    if (cache.size > CACHED_PAGES) cache.delete(cache.keys().next().value as string);
    return page;
  }

  function saveScrollPosition(): void {
    clearTimeout(scrollSaveTimer);
    const state: HistoryEntryState = { ...(history.state as HistoryEntryState | null), scrollY };
    history.replaceState(state, "");
  }

  async function render(url: URL, mode: "push" | "pop", restoredScrollY?: number): Promise<void> {
    const navigation = ++latestNavigation;
    if (mode === "push") saveScrollPosition();

    try {
      const page = await fetchCached(url);
      if (navigation !== latestNavigation) return;

      const next = new DOMParser().parseFromString(page.html, "text/html");
      applyPage(document, next, { beforeRemove: options.onLeave });

      const finalUrl = new URL(page.url);
      finalUrl.hash = url.hash;
      if (mode === "push") history.pushState({}, "", finalUrl);
      currentKey = pageKey(finalUrl);
    } catch {
      if (navigation === latestNavigation) options.fallback(url);
      return;
    }

    if (restoredScrollY !== undefined) scrollTo(0, restoredScrollY);
    else if (!scrollToHash(url.hash)) scrollTo(0, 0);
    document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true });
    options.onEnter?.();
  }

  const onClick = (event: MouseEvent) => {
    const anchor = anchorOf(event.target);
    const url = anchor && swappableUrl(event, anchor, new URL(location.href));
    if (!url) return;
    event.preventDefault();
    void render(url, "push");
  };

  const onLinkApproach = (event: Event) => {
    const anchor = anchorOf(event.target);
    const url = anchor && swappableLinkUrl(anchor, new URL(location.href));
    if (url) fetchCached(url).catch(() => {});
  };

  const onPopState = (event: PopStateEvent) => {
    const url = new URL(location.href);
    // A move between sections of the same page: the browser scrolls by itself.
    if (pageKey(url) === currentKey) return;
    const state = event.state as HistoryEntryState | null;
    void render(url, "pop", state?.scrollY ?? (url.hash ? undefined : 0));
  };

  const onScroll = () => {
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(saveScrollPosition, SCROLL_SAVE_DELAY);
  };

  const APPROACH_EVENTS = ["pointerover", "focusin", "touchstart"] as const;

  return {
    start() {
      history.scrollRestoration = "manual";
      document.addEventListener("click", onClick);
      for (const type of APPROACH_EVENTS)
        document.addEventListener(type, onLinkApproach, { passive: true });
      window.addEventListener("popstate", onPopState);
      window.addEventListener("scroll", onScroll, { passive: true });
    },
    stop() {
      clearTimeout(scrollSaveTimer);
      document.removeEventListener("click", onClick);
      for (const type of APPROACH_EVENTS) document.removeEventListener(type, onLinkApproach);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("scroll", onScroll);
    },
    async navigate(target) {
      const url = new URL(target, location.href);
      // A section of the current page: the browser scrolls to it without loading anything.
      if (pageKey(url) === currentKey) options.fallback(url);
      else await render(url, "push");
    },
  };
}
