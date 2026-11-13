import type { IslandEnhancer } from "../islands/mount-islands";

let tabGroupCount = 0;

const NAVIGATION_KEYS = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

function tabLabel(panel: Element, index: number): string {
  const title = panel.querySelector(".md-codeblock__title")?.textContent?.trim();
  const language = panel.querySelector(".md-codeblock__lang")?.textContent?.trim();
  return title || language || `Exemple ${index + 1}`;
}

function nextIndex(key: string, current: number, count: number): number {
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    default:
      return count - 1;
  }
}

/**
 * Island enhancer: turns sibling code blocks into tabs (WAI-ARIA tabs pattern,
 * automatic activation). Without JavaScript, the blocks simply follow each other.
 */
export const enhance: IslandEnhancer = (element, props) => {
  const panels = [...element.querySelectorAll<HTMLElement>("figure.md-codeblock")];
  const container = panels[0]?.parentElement;
  if (panels.length < 2 || !container) return;

  const groupId = `code-tabs-${++tabGroupCount}`;
  const tablist = document.createElement("div");
  tablist.className = "md-tabs__list";
  tablist.setAttribute("role", "tablist");
  if (typeof props.label === "string") tablist.setAttribute("aria-label", props.label);

  const tabs = panels.map((panel, index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "md-tab";
    tab.id = `${groupId}-tab-${index}`;
    tab.textContent = tabLabel(panel, index);
    tab.setAttribute("role", "tab");

    panel.id ||= `${groupId}-panel-${index}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.setAttribute("aria-controls", panel.id);

    tablist.append(tab);
    return tab;
  });

  const select = (selectedIndex: number) => {
    tabs.forEach((tab, index) => {
      const isSelected = index === selectedIndex;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      (panels[index] as HTMLElement).hidden = !isSelected;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(index));
    tab.addEventListener("keydown", (event) => {
      if (!NAVIGATION_KEYS.has(event.key)) return;
      event.preventDefault();
      const target = nextIndex(event.key, index, tabs.length);
      select(target);
      tabs[target]?.focus();
    });
  });

  select(0);
  container.prepend(tablist);
};
