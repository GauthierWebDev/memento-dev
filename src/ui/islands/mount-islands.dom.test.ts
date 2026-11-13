import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { type IslandRenderer, mountIslands, unmountIslands } from "./mount-islands";

const TestComponent = () => null;

let rendered: { element: HTMLElement; props: Record<string, unknown> }[];
let renderer: IslandRenderer;
let observers: {
  callback: IntersectionObserverCallback;
  elements: Element[];
  options: IntersectionObserverInit | undefined;
}[];

function islandMarkup(load: string, props = "{}"): string {
  return `<md-island data-island="test" data-load="${load}" data-props='${props}'><button>Secours</button></md-island>`;
}

function setUp(markup: string, registry = { test: async () => ({ default: TestComponent }) }) {
  document.body.innerHTML = markup;
  mountIslands({ root: document, registry, loadRenderer: async () => renderer });
  return document.querySelector("md-island") as HTMLElement;
}

beforeEach(() => {
  rendered = [];
  renderer = (element, _component, props) => {
    rendered.push({ element, props });
    return () => {};
  };
  observers = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      readonly entry: (typeof observers)[number];
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        this.entry = { callback, elements: [], options };
        observers.push(this.entry);
      }
      observe(element: Element) {
        this.entry.elements.push(element);
      }
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("mountIslands", () => {
  test("mounts an island loaded immediately, with its props", async () => {
    const island = setUp(islandMarkup("load", '{"label":"Copier"}'));

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
    expect(rendered[0]).toEqual({ element: island, props: { label: "Copier" } });
    expect(island).toHaveAttribute("data-mounted");
  });

  test("waits for the first interaction before mounting an interaction island", async () => {
    const island = setUp(islandMarkup("interaction"));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(rendered).toHaveLength(0);

    island.querySelector("button")?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
  });

  test("also mounts an interaction island when the pointer comes over it", async () => {
    const island = setUp(islandMarkup("interaction"));

    island.dispatchEvent(new Event("pointerover", { bubbles: true }));

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
  });

  test("mounts a visible island once it enters the viewport", async () => {
    const island = setUp(islandMarkup("visible"));
    expect(rendered).toHaveLength(0);

    const [observer] = observers;
    observer?.callback(
      [{ isIntersecting: true, target: island } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
  });

  test("anticipates visible islands before they enter the viewport", () => {
    setUp(islandMarkup("visible"));

    expect(observers[0]?.options?.rootMargin).toBe("300px");
  });

  test("mounts an idle island when the browser is idle", async () => {
    setUp(islandMarkup("idle"));

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
  });

  test("never mounts the same island twice", async () => {
    setUp(islandMarkup("load"));
    mountIslands({
      root: document,
      registry: { test: async () => ({ default: TestComponent }) },
      loadRenderer: async () => renderer,
    });

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(rendered).toHaveLength(1);
  });

  test("replays a click made on the fallback while the island was loading", async () => {
    const clicks: string[] = [];
    renderer = (element) => {
      element.innerHTML = '<button data-island-action="toggle">Vivant</button>';
      element.querySelector("button")?.addEventListener("click", () => clicks.push("live"));
      return () => {};
    };
    const island = setUp(
      '<md-island data-island="test" data-load="interaction" data-props="{}"><button data-island-action="toggle">Secours</button></md-island>',
    );

    const fallbackButton = island.querySelector("button") as HTMLButtonElement;
    fallbackButton.dispatchEvent(new Event("touchstart", { bubbles: true }));
    fallbackButton.click();

    await vi.waitFor(() => expect(clicks).toEqual(["live"]));
  });

  test("moves the keyboard focus from the fallback to the live control", async () => {
    renderer = (element) => {
      element.innerHTML = '<button data-island-action="toggle">Vivant</button>';
      return () => {};
    };
    const island = setUp(
      '<md-island data-island="test" data-load="interaction" data-props="{}"><button data-island-action="toggle">Secours</button></md-island>',
    );

    (island.querySelector("button") as HTMLButtonElement).focus();

    await vi.waitFor(() => expect(island).toHaveAttribute("data-mounted"));
    expect(document.activeElement).toBe(island.querySelector("button"));
    expect(document.activeElement?.textContent).toBe("Vivant");
  });

  test("enhances the server markup in place, without loading the renderer", async () => {
    const loadRenderer = vi.fn(async () => renderer);
    const enhanced: { element: HTMLElement; props: Record<string, unknown> }[] = [];
    document.body.innerHTML = islandMarkup("load", '{"label":"Code"}');

    mountIslands({
      root: document,
      registry: {
        test: async () => ({
          enhance: (element: HTMLElement, props: Record<string, unknown>) => {
            enhanced.push({ element, props });
          },
        }),
      },
      loadRenderer,
    });

    await vi.waitFor(() => expect(enhanced).toHaveLength(1));
    expect(enhanced[0]?.props).toEqual({ label: "Code" });
    expect(document.querySelector("md-island button")).toHaveTextContent("Secours");
    expect(loadRenderer).not.toHaveBeenCalled();
  });

  test("opens an island from its keyboard shortcut, mounting it first", async () => {
    const clicks: string[] = [];
    renderer = (element) => {
      element.innerHTML = '<button data-island-action="open">Vivant</button>';
      element.querySelector("button")?.addEventListener("click", () => clicks.push("live"));
      return () => {};
    };
    setUp(
      '<md-island data-island="test" data-load="interaction" data-props="{}" data-shortcut="mod+k" data-shortcut-action="open"><button data-island-action="open">Secours</button></md-island>',
    );

    const shortcut = new KeyboardEvent("keydown", {
      key: "k",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shortcut);

    expect(shortcut.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(clicks).toEqual(["live"]));
  });

  test("accepts the Command key as the shortcut modifier", async () => {
    setUp(
      '<md-island data-island="test" data-load="interaction" data-props="{}" data-shortcut="mod+k" data-shortcut-action="open"><button data-island-action="open">Secours</button></md-island>',
    );

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "K", metaKey: true, bubbles: true }),
    );

    await vi.waitFor(() => expect(rendered).toHaveLength(1));
  });

  test("ignores the shortcut key pressed without its modifier", async () => {
    setUp(
      '<md-island data-island="test" data-load="interaction" data-props="{}" data-shortcut="mod+k" data-shortcut-action="open"><button data-island-action="open">Secours</button></md-island>',
    );

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(rendered).toHaveLength(0);
  });

  test("keeps the fallback and reports an unknown island", async () => {
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);

    const island = setUp(
      '<md-island data-island="ghost" data-load="load" data-props="{}"><button>Secours</button></md-island>',
    );

    await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce());
    expect(String(reportError.mock.calls[0]?.[0])).toContain('Unknown island "ghost"');
    expect(island.querySelector("button")).toHaveTextContent("Secours");
  });
});

describe("unmountIslands", () => {
  test("disposes the components and enhancers mounted within a part of the page", async () => {
    const disposed: string[] = [];
    renderer = (element) => () => disposed.push(element.id);
    document.body.innerHTML = `
      <div id="leaving">
        <md-island id="component" data-island="component" data-load="load" data-props="{}"></md-island>
        <md-island id="enhancer" data-island="enhancer" data-load="load" data-props="{}"></md-island>
      </div>
      <md-island id="staying" data-island="component" data-load="load" data-props="{}"></md-island>`;
    mountIslands({
      root: document,
      registry: {
        component: async () => ({ default: TestComponent }),
        enhancer: async () => ({
          enhance: (element: HTMLElement) => () => disposed.push(element.id),
        }),
      },
      loadRenderer: async () => renderer,
    });
    await vi.waitFor(() => expect(document.querySelectorAll("[data-mounted]")).toHaveLength(3));

    unmountIslands(document.getElementById("leaving") as HTMLElement);

    expect(disposed.sort()).toEqual(["component", "enhancer"]);
  });

  test("never mounts an island removed while it was loading", async () => {
    const island = setUp(islandMarkup("load"));
    island.remove();

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(rendered).toHaveLength(0);
  });
});
