import { createComponent, render } from "solid-js/web";
import type { IslandRenderer } from "./mount-islands";

/** Replaces the server-rendered fallback by the live component. */
export const renderIsland: IslandRenderer = (element, component, props) => {
  element.replaceChildren();
  render(() => createComponent(component, props), element);
};
