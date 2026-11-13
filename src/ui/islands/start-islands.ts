import { mountIslands } from "./mount-islands";
import { islandRegistry } from "./registry";

/** Client entry of HTML-only pages: the only JavaScript loaded upfront. */
export function startIslands(): void {
  mountIslands({
    root: document,
    registry: islandRegistry,
    loadRenderer: () => import("./render-island").then((module) => module.renderIsland),
  });
}
