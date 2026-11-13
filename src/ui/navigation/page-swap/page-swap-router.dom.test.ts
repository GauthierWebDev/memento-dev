import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createPageSwapRouter, type FetchedPage, type PageSwapRouter } from "./page-swap-router";

function pageHtml(title: string, path: string): string {
  return `<!doctype html><html><head><title>${title}</title></head><body><div id="root">
    <header>En-tête</header>
    <div id="page"><div class="md-docs">
      <nav id="navigation"><a href="${path}" aria-current="page">${title}</a></nav>
      <main id="contenu" tabindex="-1"><h1>${title}</h1><h2 id="suite">Suite</h2>
        <a id="next" href="/b">Page B</a><a id="anchor" href="#suite">Suite</a></main>
      <div class="md-docs__toc"></div>
    </div></div>
  </div></body></html>`;
}

let fetchPage: ReturnType<typeof vi.fn<(url: URL) => Promise<FetchedPage>>>;
let fallback: ReturnType<typeof vi.fn<(url: URL) => void>>;
let onEnter: ReturnType<typeof vi.fn<() => void>>;
let router: PageSwapRouter;

const served = (title: string, path: string): FetchedPage => ({
  url: new URL(path, location.origin),
  html: pageHtml(title, path),
});

function click(element: Element, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent("click", { button: 0, bubbles: true, cancelable: true, ...init });
  element.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  history.replaceState(null, "", "/a");
  const current = new DOMParser().parseFromString(pageHtml("Page A", "/a"), "text/html");
  document.head.innerHTML = current.head.innerHTML;
  document.body.innerHTML = current.body.innerHTML;
  vi.stubGlobal("scrollTo", vi.fn());
  fetchPage = vi.fn(async (url: URL) =>
    served(`Page ${url.pathname.slice(1).toUpperCase()}`, url.pathname),
  );
  fallback = vi.fn();
  onEnter = vi.fn();
  router = createPageSwapRouter({ fetchPage, fallback, onEnter });
  router.start();
});

afterEach(() => {
  router.stop();
  vi.unstubAllGlobals();
});

describe("page-swap router", () => {
  test("renders the page of a followed link without loading a new document", async () => {
    const event = click(document.getElementById("next") as Element);

    expect(event.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(document.querySelector("h1")).toHaveTextContent("Page B"));
    expect(location.pathname).toBe("/b");
    expect(document.title).toBe("Page B");
    expect(onEnter).toHaveBeenCalledOnce();
  });

  test("starts the new page from its top, the keyboard focus on its main content", async () => {
    click(document.getElementById("next") as Element);

    await vi.waitFor(() => expect(onEnter).toHaveBeenCalled());
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(document.activeElement).toBe(document.getElementById("contenu"));
  });

  test("scrolls to the section a link points to", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    document.getElementById("next")?.setAttribute("href", "/b#suite");

    click(document.getElementById("next") as Element);

    await vi.waitFor(() => expect(onEnter).toHaveBeenCalled());
    expect(location.hash).toBe("#suite");
    expect(scrollIntoView).toHaveBeenCalled();
  });

  test("leaves a click with a modifier to the browser", () => {
    const event = click(document.getElementById("next") as Element, { ctrlKey: true });

    expect(event.defaultPrevented).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  test("falls back to a full load when the page cannot be fetched", async () => {
    fetchPage.mockRejectedValueOnce(new TypeError("Network error"));

    click(document.getElementById("next") as Element);

    await vi.waitFor(() => expect(fallback).toHaveBeenCalledWith(new URL("/b", location.origin)));
    expect(document.querySelector("h1")).toHaveTextContent("Page A");
  });

  test("renders the previous page on history back, at its scroll position", async () => {
    history.replaceState({ scrollY: 420 }, "", "/c");
    window.dispatchEvent(new PopStateEvent("popstate", { state: { scrollY: 420 } }));

    await vi.waitFor(() => expect(document.querySelector("h1")).toHaveTextContent("Page C"));
    expect(scrollTo).toHaveBeenCalledWith(0, 420);
  });

  test("leaves the history moves between sections of the same page to the browser", async () => {
    history.replaceState(null, "", "/a#suite");
    window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fetchPage).not.toHaveBeenCalled();
  });

  test("renders only the last of two quick navigations", async () => {
    let releaseSlowPage: () => void = () => {};
    fetchPage.mockImplementationOnce(
      (url) =>
        new Promise((resolve) => (releaseSlowPage = () => resolve(served("Lente", url.pathname)))),
    );

    void router.navigate("/lente");
    await router.navigate("/b");
    releaseSlowPage();
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(document.querySelector("h1")).toHaveTextContent("Page B");
    expect(location.pathname).toBe("/b");
  });

  test("prefetches a page when its link is hovered, and fetches it only once", async () => {
    const link = document.getElementById("next") as Element;

    link.dispatchEvent(new MouseEvent("pointerover", { bubbles: true }));
    click(link);

    await vi.waitFor(() => expect(document.querySelector("h1")).toHaveTextContent("Page B"));
    expect(fetchPage).toHaveBeenCalledOnce();
  });

  test("releases the islands of the replaced parts before rendering the new page", async () => {
    const onLeave = vi.fn();
    router.stop();
    router = createPageSwapRouter({ fetchPage, fallback, onEnter, onLeave });
    router.start();
    const main = document.querySelector("main");

    click(document.getElementById("next") as Element);

    await vi.waitFor(() => expect(onEnter).toHaveBeenCalled());
    expect(onLeave).toHaveBeenCalledWith(main);
  });

  test("leaves a navigation to a section of the current page to the browser", async () => {
    await router.navigate("/a#suite");

    expect(fetchPage).not.toHaveBeenCalled();
    expect(fallback).toHaveBeenCalledWith(new URL("/a#suite", location.origin));
  });
});
