export type ColorTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "memento-dev:theme";

type ThemeStorage = Pick<Storage, "getItem" | "setItem">;

function isColorTheme(value: unknown): value is ColorTheme {
  return value === "dark" || value === "light";
}

/** The theme explicitly chosen by the visitor, if any. */
export function readStoredTheme(storage: ThemeStorage): ColorTheme | undefined {
  try {
    const value = storage.getItem(THEME_STORAGE_KEY);
    return isColorTheme(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function storeTheme(storage: ThemeStorage, theme: ColorTheme): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked (private browsing, policies): the choice lasts for the page only.
  }
}

/** Forces a theme on the document, overriding the system preference. */
export function applyTheme(root: HTMLElement, theme: ColorTheme): void {
  root.dataset.theme = theme;
}

/** The theme in effect: the forced one, or else the system preference. */
export function currentTheme(root: HTMLElement, system: { prefersLight: boolean }): ColorTheme {
  const forcedTheme = root.dataset.theme;
  if (isColorTheme(forcedTheme)) return forcedTheme;
  return system.prefersLight ? "light" : "dark";
}

/**
 * Inline script run in <head>, before the first paint: applies the stored theme
 * (no flash of the wrong theme) and flags that JavaScript is available.
 */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){var root=document.documentElement;root.dataset.js="";try{var theme=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(theme==="dark"||theme==="light")root.dataset.theme=theme}catch(error){}})();`;
