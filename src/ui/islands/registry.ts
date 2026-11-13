import type { IslandRegistry } from "./mount-islands";

/** Every island of the site, loaded on demand. */
export const islandRegistry = {
  "code-tabs": () => import("../code/code-tabs"),
  "copy-code": () => import("../code/copy-code"),
  "theme-toggle": () => import("../theme/ThemeToggle"),
} satisfies IslandRegistry;

export type IslandName = keyof typeof islandRegistry;
