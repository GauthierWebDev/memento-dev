import { afterEach, describe, expect, test } from "vitest";
import { swappableUrl } from "./swappable-url";

const CURRENT = new URL("http://site.test/docs/react/hooks");

function clickOn(html: string, init: MouseEventInit = {}) {
  document.body.innerHTML = html;
  const anchor = document.querySelector("a") as HTMLAnchorElement;
  const event = new MouseEvent("click", { button: 0, bubbles: true, cancelable: true, ...init });
  return swappableUrl(event, anchor, CURRENT);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("swappableUrl", () => {
  test("takes over a plain click on a link to another page of the site", () => {
    expect(clickOn('<a href="/docs/react/use-reducer">useReducer</a>')?.href).toBe(
      "http://site.test/docs/react/use-reducer",
    );
  });

  test("keeps the hash of the target page", () => {
    expect(clickOn('<a href="/docs/merise#mcd">MCD</a>')?.hash).toBe("#mcd");
  });

  test.each([
    ["a middle click", { button: 1 }],
    ["a click with Ctrl", { ctrlKey: true }],
    ["a click with Command", { metaKey: true }],
    ["a click with Shift", { shiftKey: true }],
    ["a click with Alt", { altKey: true }],
  ])("leaves %s to the browser (new tab, window…)", (_label, init) => {
    expect(clickOn('<a href="/docs/react">React</a>', init)).toBeUndefined();
  });

  test.each([
    ["another site", '<a href="https://developer.mozilla.org/fr/">MDN</a>'],
    ["another target", '<a href="/docs/react" target="_blank">React</a>'],
    ["a download", '<a href="/docs/react" download>React</a>'],
    ["a file", '<a href="/downloads/dwwm/REAC.pdf">PDF</a>'],
    ["a data file", '<a href="/sitemap.xml">Sitemap</a>'],
    ["an anchor of the current page", '<a href="#use-effect">useEffect</a>'],
    [
      "an anchor of the current page written in full",
      '<a href="/docs/react/hooks#use-effect">useEffect</a>',
    ],
    ["an opted-out link", '<a href="/docs/react" data-no-swap>React</a>'],
  ])("leaves a link to %s to the browser", (_label, html) => {
    expect(clickOn(html)).toBeUndefined();
  });

  test("leaves a click already handled by the page to it", () => {
    document.body.innerHTML = '<a href="/docs/react">React</a>';
    const anchor = document.querySelector("a") as HTMLAnchorElement;
    const event = new MouseEvent("click", { button: 0, cancelable: true });
    event.preventDefault();

    expect(swappableUrl(event, anchor, CURRENT)).toBeUndefined();
  });
});
