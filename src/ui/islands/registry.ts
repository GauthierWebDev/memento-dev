import type { IslandRegistry } from "./mount-islands";

/** Every island of the site, loaded on demand. */
export const islandRegistry = {
  "copy-code": () => import("../code/copy-code"),
  quiz: () => import("../content/quiz-enhancer"),
  search: () => import("../search/Search"),
  tabs: () => import("../content/tabs-enhancer"),
  "theme-toggle": () => import("../theme/ThemeToggle"),
  "toc-spy": () => import("../navigation/toc-spy"),
} satisfies IslandRegistry;

export type IslandName = keyof typeof islandRegistry;
