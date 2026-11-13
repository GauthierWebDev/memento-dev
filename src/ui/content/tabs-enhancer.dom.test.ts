import { afterEach, describe, expect, test } from "vitest";
import { enhance } from "./tabs-enhancer";

function codeBlock(title: string, code: string): string {
  return `<figure class="md-codeblock"><figcaption class="md-codeblock__bar"><span class="md-codeblock__title">${title}</span></figcaption><pre tabindex="0"><code>${code}</code></pre></figure>`;
}

function setUp(blocks: string[]): HTMLElement {
  document.body.innerHTML = `<md-island><div class="md-tabs__panels">${blocks.join("")}</div></md-island>`;
  const island = document.querySelector("md-island") as HTMLElement;
  enhance(island, { label: "Fichiers de l'exemple" });
  return island;
}

const tabs = (island: HTMLElement) => [...island.querySelectorAll<HTMLElement>('[role="tab"]')];
const panels = (island: HTMLElement) => [
  ...island.querySelectorAll<HTMLElement>('[role="tabpanel"]'),
];

function press(element: HTMLElement, key: string) {
  element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("tabs enhancer", () => {
  test("turns the code blocks into tabs named after their files", () => {
    const island = setUp([codeBlock("App.tsx", "a"), codeBlock("TodoList.tsx", "b")]);

    expect(island.querySelector('[role="tablist"]')).toHaveAttribute(
      "aria-label",
      "Fichiers de l'exemple",
    );
    expect(tabs(island).map((tab) => tab.textContent)).toEqual(["App.tsx", "TodoList.tsx"]);
  });

  test("shows the first panel only", () => {
    const island = setUp([codeBlock("App.tsx", "a"), codeBlock("TodoList.tsx", "b")]);

    expect(tabs(island).map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(panels(island).map((panel) => panel.hidden)).toEqual([false, true]);
  });

  test("links every tab to its panel", () => {
    const island = setUp([codeBlock("App.tsx", "a"), codeBlock("TodoList.tsx", "b")]);
    const [firstTab] = tabs(island);
    const [firstPanel] = panels(island);

    expect(firstTab).toHaveAttribute("aria-controls", firstPanel?.id);
    expect(firstPanel).toHaveAttribute("aria-labelledby", firstTab?.id);
  });

  test("selects a tab when it is clicked", () => {
    const island = setUp([codeBlock("App.tsx", "a"), codeBlock("TodoList.tsx", "b")]);

    tabs(island)[1]?.click();

    expect(tabs(island).map((tab) => tab.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(panels(island).map((panel) => panel.hidden)).toEqual([true, false]);
  });

  test("keeps a single tab in the keyboard sequence", () => {
    const island = setUp([codeBlock("App.tsx", "a"), codeBlock("TodoList.tsx", "b")]);

    expect(tabs(island).map((tab) => tab.tabIndex)).toEqual([0, -1]);
  });

  test("moves between tabs with the arrow, Home and End keys", () => {
    const island = setUp([codeBlock("A.ts", "a"), codeBlock("B.ts", "b"), codeBlock("C.ts", "c")]);
    const [first, second, third] = tabs(island) as [HTMLElement, HTMLElement, HTMLElement];
    first.focus();

    press(first, "ArrowRight");
    expect(document.activeElement).toBe(second);
    expect(second).toHaveAttribute("aria-selected", "true");

    press(second, "End");
    expect(document.activeElement).toBe(third);

    press(third, "ArrowRight");
    expect(document.activeElement).toBe(first);

    press(first, "ArrowLeft");
    expect(document.activeElement).toBe(third);

    press(third, "Home");
    expect(document.activeElement).toBe(first);
  });

  test("leaves a single code block untouched", () => {
    const island = setUp([codeBlock("App.tsx", "a")]);

    expect(island.querySelector('[role="tablist"]')).toBeNull();
  });

  test("names text panels after their label, hidden once the tabs exist", () => {
    const island = setUp([
      '<div class="md-tab-panel" data-tab-label="Livre"><p class="md-tab-panel__label">Livre</p><p>Un livre.</p></div>',
      '<div class="md-tab-panel" data-tab-label="Arbre"><p class="md-tab-panel__label">Arbre</p><p>Un arbre.</p></div>',
    ]);

    expect(tabs(island).map((tab) => tab.textContent)).toEqual(["Livre", "Arbre"]);
    expect(panels(island)[0]?.querySelector(".md-tab-panel__label")).toHaveAttribute("hidden");
  });
});
