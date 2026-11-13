import type { Component } from "solid-js";
import { DEFAULT_LOAD_STRATEGY, type IslandLoadStrategy } from "./load-strategy";

// biome-ignore lint/suspicious/noExplicitAny: islands receive props parsed from JSON.
export type IslandComponent = Component<any>;

export type IslandRegistry = Readonly<Record<string, () => Promise<{ default: IslandComponent }>>>;

/** Renders a component in place of the island fallback (see render-island.ts). */
export type IslandRenderer = (
  element: HTMLElement,
  component: IslandComponent,
  props: Record<string, unknown>,
) => void;

export interface MountIslandsOptions {
  readonly root: ParentNode;
  readonly registry: IslandRegistry;
  /** Loads the renderer lazily, so that Solid is only downloaded when an island mounts. */
  readonly loadRenderer: () => Promise<IslandRenderer>;
}

const INTERACTION_EVENTS = ["pointerover", "focusin", "touchstart"] as const;

/** Attribute shared by a fallback control and its live counterpart, to replay early clicks. */
const ACTION_ATTRIBUTE = "data-island-action";

/** Remembers the last action clicked on the fallback until the island is mounted. */
function recordPendingAction(element: HTMLElement): () => string | undefined {
  let pendingAction: string | undefined;
  const onClick = (event: Event) => {
    const control = (event.target as Element).closest(`[${ACTION_ATTRIBUTE}]`);
    if (!control) return;
    event.preventDefault();
    pendingAction = control.getAttribute(ACTION_ATTRIBUTE) ?? undefined;
  };
  element.addEventListener("click", onClick);

  return () => {
    element.removeEventListener("click", onClick);
    return pendingAction;
  };
}

function schedule(element: HTMLElement, strategy: IslandLoadStrategy, mount: () => void): void {
  switch (strategy) {
    case "load":
      mount();
      return;
    case "idle":
      if ("requestIdleCallback" in window) window.requestIdleCallback(mount);
      else setTimeout(mount, 1);
      return;
    case "visible": {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        mount();
      });
      observer.observe(element);
      return;
    }
    case "interaction": {
      const mountOnce = () => {
        for (const type of INTERACTION_EVENTS) element.removeEventListener(type, mountOnce);
        mount();
      };
      for (const type of INTERACTION_EVENTS) {
        element.addEventListener(type, mountOnce, { passive: true });
      }
    }
  }
}

async function mountIsland(element: HTMLElement, options: MountIslandsOptions): Promise<void> {
  const name = element.dataset.island ?? "";
  const load = options.registry[name];
  if (!load) throw new Error(`Unknown island "${name}".`);

  const takePendingAction = recordPendingAction(element);
  const [{ default: component }, render] = await Promise.all([load(), options.loadRenderer()]);
  const props = JSON.parse(element.dataset.props ?? "{}") as Record<string, unknown>;

  render(element, component, props);
  element.dataset.mounted = "";

  const pendingAction = takePendingAction();
  if (pendingAction) {
    element
      .querySelector<HTMLElement>(`[${ACTION_ATTRIBUTE}="${CSS.escape(pendingAction)}"]`)
      ?.click();
  }
}

/** Mounts every island of the page according to its loading strategy. */
export function mountIslands(options: MountIslandsOptions): void {
  for (const element of options.root.querySelectorAll<HTMLElement>(
    "md-island:not([data-scheduled])",
  )) {
    element.dataset.scheduled = "";
    const strategy = (element.dataset.load ?? DEFAULT_LOAD_STRATEGY) as IslandLoadStrategy;

    schedule(element, strategy, () => {
      mountIsland(element, options).catch((error: unknown) => reportError(error));
    });
  }
}
