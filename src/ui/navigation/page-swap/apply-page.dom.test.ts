import { beforeEach, describe, expect, test } from "vitest";
import { applyPage } from "./apply-page";

function docsPage(title: string, current: string, body: string): string {
  return `<!doctype html><html lang="fr"><head>
    <title>${title} · Memento Dev</title>
    <meta name="description" content="Description de ${title}">
    <link rel="canonical" href="https://memento-dev.fr/${current}">
    <meta property="og:title" content="${title}">
    <script type="application/ld+json">{"headline":"${title}"}</script>
    <link rel="stylesheet" href="/assets/app.css">
  </head><body><div id="root">
    <header>En-tête</header>
    <div id="page"><div class="md-docs">
      <nav id="navigation"><a href="/${current}" aria-current="page">${current}</a></nav>
      <main id="contenu"><h1>${title}</h1>${body}</main>
      <div class="md-docs__toc"><nav aria-label="Sur cette page">${title}</nav></div>
    </div></div>
    <footer>Pied de page</footer>
  </div></body></html>`;
}

const errorPage = `<!doctype html><html><head><title>Page introuvable</title></head><body><div id="root">
  <header>En-tête</header><div id="page"><main id="contenu"><h1>Page introuvable</h1></main></div><footer>Pied</footer>
</div></body></html>`;

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

beforeEach(() => {
  const current = parse(docsPage("Hooks", "hooks", "<p>Les hooks.</p>"));
  document.head.innerHTML = current.head.innerHTML;
  document.body.innerHTML = current.body.innerHTML;
});

describe("applyPage", () => {
  test("replaces the main content and the table of contents", () => {
    applyPage(document, parse(docsPage("useReducer", "use-reducer", "<p>Les reducers.</p>")));

    expect(document.querySelector("main h1")).toHaveTextContent("useReducer");
    expect(document.querySelector("main p")).toHaveTextContent("Les reducers.");
    expect(document.querySelector(".md-docs__toc")).toHaveTextContent("useReducer");
  });

  test("keeps the sidebar element, so that it keeps its scroll position, and updates its links", () => {
    const sidebar = document.getElementById("navigation");

    applyPage(document, parse(docsPage("useReducer", "use-reducer", "")));

    expect(document.getElementById("navigation")).toBe(sidebar);
    expect(sidebar?.querySelector('[aria-current="page"]')).toHaveAttribute("href", "/use-reducer");
  });

  test("keeps the header and the footer", () => {
    const header = document.querySelector("header");

    applyPage(document, parse(docsPage("useReducer", "use-reducer", "")));

    expect(document.querySelector("header")).toBe(header);
  });

  test("updates the title and the metadata of the head, other tags untouched", () => {
    const stylesheet = document.querySelector('link[rel="stylesheet"]');

    applyPage(document, parse(docsPage("useReducer", "use-reducer", "")));

    expect(document.title).toBe("useReducer · Memento Dev");
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "Description de useReducer",
    );
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://memento-dev.fr/use-reducer",
    );
    expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "useReducer",
    );
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain(
      "useReducer",
    );
    expect(document.querySelector('link[rel="stylesheet"]')).toBe(stylesheet);
  });

  test("replaces the whole page area when the layouts differ, such as for the error page", () => {
    applyPage(document, parse(errorPage));

    expect(document.getElementById("navigation")).toBeNull();
    expect(document.querySelector("main")).toHaveTextContent("Page introuvable");
    expect(document.querySelector('meta[name="description"]')).toBeNull();
  });

  test("lets the caller release the parts of the page about to be removed", () => {
    const main = document.querySelector("main");
    const removed: { part: Element; wasConnected: boolean }[] = [];

    applyPage(document, parse(docsPage("useReducer", "use-reducer", "")), {
      beforeRemove: (part) => removed.push({ part, wasConnected: part.isConnected }),
    });

    expect(removed).toContainEqual({ part: main, wasConnected: true });
  });
});
