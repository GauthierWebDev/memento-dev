import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { enhance } from "./toc-spy";

let observerCallback: IntersectionObserverCallback;
let observed: Element[];
let disconnected: boolean;

beforeEach(() => {
  // A long page, read from its top.
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: 3_000,
    configurable: true,
  });
  vi.stubGlobal("innerHeight", 800);
  vi.stubGlobal("scrollY", 0);
  observed = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe(element: Element) {
        observed.push(element);
      }
      disconnect() {
        disconnected = true;
      }
    },
  );
  disconnected = false;
  document.body.innerHTML = `
    <article><h2 id="intro">Intro</h2><p>…</p><h3 id="details">Détails</h3><h2 id="suite">Suite</h2></article>
    <md-island><nav><a href="#intro">Intro</a><a href="#details">Détails</a><a href="#suite">Suite</a></nav></md-island>`;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function headingCrosses(id: string, isIntersecting: boolean) {
  const target = document.getElementById(id) as Element;
  observerCallback(
    [{ target, isIntersecting } as unknown as IntersectionObserverEntry],
    {} as IntersectionObserver,
  );
}

const currentLinks = () =>
  [...document.querySelectorAll('a[aria-current="true"]')].map((link) => link.getAttribute("href"));

describe("toc-spy enhancer", () => {
  test("observes the headings listed in the table of contents", () => {
    enhance(document.querySelector("md-island") as HTMLElement, {});

    expect(observed.map((element) => element.id)).toEqual(["intro", "details", "suite"]);
  });

  test("marks the link of the section being read", () => {
    enhance(document.querySelector("md-island") as HTMLElement, {});

    headingCrosses("details", true);

    expect(currentLinks()).toEqual(["#details"]);
  });

  test("moves the mark when another section is reached", () => {
    enhance(document.querySelector("md-island") as HTMLElement, {});

    headingCrosses("intro", true);
    headingCrosses("suite", true);

    expect(currentLinks()).toEqual(["#suite"]);
  });

  test("marks the last section once the reader reaches the bottom of the page", () => {
    enhance(document.querySelector("md-island") as HTMLElement, {});
    headingCrosses("intro", true);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 1_500,
      configurable: true,
    });
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("scrollY", 700);

    window.dispatchEvent(new Event("scroll"));

    expect(currentLinks()).toEqual(["#suite"]);
  });

  test("marks the last section when the page is already at its bottom once enhanced", () => {
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 1_500,
      configurable: true,
    });
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("scrollY", 700);

    enhance(document.querySelector("md-island") as HTMLElement, {});

    expect(currentLinks()).toEqual(["#suite"]);
  });

  test("keeps the last section marked at the bottom when a heading then crosses the band", () => {
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: 1_500,
      configurable: true,
    });
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("scrollY", 700);
    enhance(document.querySelector("md-island") as HTMLElement, {});

    headingCrosses("intro", true);

    expect(currentLinks()).toEqual(["#suite"]);
  });

  test("stops following the reading once disposed, when the page is left", () => {
    const dispose = enhance(document.querySelector("md-island") as HTMLElement, {});
    dispose?.();

    vi.stubGlobal("scrollY", 2_200);
    window.dispatchEvent(new Event("scroll"));

    expect(disconnected).toBe(true);
    expect(currentLinks()).toEqual([]);
  });
});
