import { mountIslands } from "./mount-islands";
import { islandRegistry } from "./registry";

/** Mounts the islands of the page not scheduled yet: on load, then after each page swap. */
export function startIslands(): void {
  mountIslands({
    root: document,
    registry: islandRegistry,
    loadRenderer: () => import("./render-island").then((module) => module.renderIsland),
  });
}
