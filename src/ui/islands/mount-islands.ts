import type { Component } from "solid-js";
import { DEFAULT_LOAD_STRATEGY, type IslandLoadStrategy } from "./load-strategy";

// biome-ignore lint/suspicious/noExplicitAny: islands receive props parsed from JSON.
export type IslandComponent = Component<any>;

/** Makes the server markup interactive in place, without any framework. */
export type IslandEnhancer = (element: HTMLElement, props: Record<string, unknown>) => void;

/**
 * An island is either a Solid component replacing the server fallback, or an
 * enhancer wiring behaviour onto the server markup.
 */
export type IslandModule =
  | { readonly default: IslandComponent }
  | { readonly enhance: IslandEnhancer };

export type IslandRegistry = Readonly<Record<string, () => Promise<IslandModule>>>;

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

/** Visible islands mount slightly before entering the viewport, so that readers never see the swap. */
const VISIBLE_ROOT_MARGIN = "300px";

const INTERACTION_EVENTS = ["pointerover", "focusin", "touchstart"] as const;

/** Attribute shared by a fallback control and its live counterpart. */
const ACTION_ATTRIBUTE = "data-island-action";

function actionSelector(action: string): string {
  return `[${ACTION_ATTRIBUTE}="${CSS.escape(action)}"]`;
}

function actionOf(target: EventTarget | null): string | undefined {
  if (!(target instanceof Element)) return undefined;
  return target.closest(`[${ACTION_ATTRIBUTE}]`)?.getAttribute(ACTION_ATTRIBUTE) ?? undefined;
}

interface PendingInteractions {
  readonly clickedAction: string | undefined;
  readonly focusedAction: string | undefined;
}

/**
 * Records what happens on the fallback while the island loads: the control
 * clicked (to replay the click) and the control holding the keyboard focus (to
 * move the focus to the live control once the fallback is replaced).
 */
function recordInteractions(element: HTMLElement, trigger?: Event): () => PendingInteractions {
  let clickedAction: string | undefined;
  let focusedAction = trigger?.type === "focusin" ? actionOf(trigger.target) : undefined;

  const onClick = (event: Event) => {
    const action = actionOf(event.target);
    if (!action) return;
    event.preventDefault();
    clickedAction = action;
  };
  const onFocusIn = (event: Event) => {
    focusedAction = actionOf(event.target);
  };
  const onFocusOut = (event: FocusEvent) => {
    if (!element.contains(event.relatedTarget as Node | null)) focusedAction = undefined;
  };

  element.addEventListener("click", onClick);
  element.addEventListener("focusin", onFocusIn);
  element.addEventListener("focusout", onFocusOut);

  return () => {
    element.removeEventListener("click", onClick);
    element.removeEventListener("focusin", onFocusIn);
    element.removeEventListener("focusout", onFocusOut);
    return { clickedAction, focusedAction };
  };
}

function schedule(
  element: HTMLElement,
  strategy: IslandLoadStrategy,
  mount: (trigger?: Event) => void,
): void {
  switch (strategy) {
    case "load":
      mount();
      return;
    case "idle":
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => mount());
      else setTimeout(mount, 1);
      return;
    case "visible": {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          mount();
        },
        { rootMargin: VISIBLE_ROOT_MARGIN },
      );
      observer.observe(element);
      return;
    }
    case "interaction": {
      const mountOnce = (event: Event) => {
        for (const type of INTERACTION_EVENTS) element.removeEventListener(type, mountOnce);
        mount(event);
      };
      for (const type of INTERACTION_EVENTS) {
        element.addEventListener(type, mountOnce, { passive: true });
      }
    }
  }
}

async function mountIsland(
  element: HTMLElement,
  options: MountIslandsOptions,
  trigger?: Event,
): Promise<void> {
  const name = element.dataset.island ?? "";
  const load = options.registry[name];
  if (!load) throw new Error(`Unknown island "${name}".`);

  const stopRecording = recordInteractions(element, trigger);
  const module = await load();
  const props = JSON.parse(element.dataset.props ?? "{}") as Record<string, unknown>;

  if ("enhance" in module) {
    const { clickedAction } = stopRecording();
    module.enhance(element, props);
    element.dataset.mounted = "";
    if (clickedAction) element.querySelector<HTMLElement>(actionSelector(clickedAction))?.click();
    return;
  }

  const render = await options.loadRenderer();
  const { clickedAction, focusedAction } = stopRecording();

  render(element, module.default, props);
  element.dataset.mounted = "";

  const liveControl = (action: string) =>
    element.querySelector<HTMLElement>(actionSelector(action));

  if (focusedAction) liveControl(focusedAction)?.focus();
  if (clickedAction) liveControl(clickedAction)?.click();
}

/** Whether a key press matches a shortcut such as `mod+k` (mod: Command or Control). */
function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const [modifier, key] = shortcut.toLowerCase().split("+");
  const hasModifier = modifier === "mod" ? event.metaKey || event.ctrlKey : false;
  return hasModifier && event.key.toLowerCase() === key;
}

/**
 * `data-shortcut` and `data-shortcut-action` on an island: the shortcut focuses
 * then clicks the control of that action, which mounts the island first if
 * needed (the click is then replayed on the live control).
 */
function bindShortcut(element: HTMLElement): void {
  const { shortcut, shortcutAction } = element.dataset;
  if (!(shortcut && shortcutAction)) return;

  document.addEventListener("keydown", (event) => {
    if (!matchesShortcut(event, shortcut)) return;
    const control = element.querySelector<HTMLElement>(actionSelector(shortcutAction));
    if (!control) return;
    event.preventDefault();
    control.focus();
    control.click();
  });
}

/** Mounts every island of the page according to its loading strategy. */
export function mountIslands(options: MountIslandsOptions): void {
  for (const element of options.root.querySelectorAll<HTMLElement>(
    "md-island:not([data-scheduled])",
  )) {
    element.dataset.scheduled = "";
    bindShortcut(element);
    const strategy = (element.dataset.load ?? DEFAULT_LOAD_STRATEGY) as IslandLoadStrategy;

    schedule(element, strategy, (trigger) => {
      mountIsland(element, options, trigger).catch((error: unknown) => reportError(error));
    });
  }
}
