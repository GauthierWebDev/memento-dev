import { createSignal } from "solid-js";
import { ThemeToggleButton } from "./ThemeToggleButton";
import { applyTheme, type ColorTheme, currentTheme, storeTheme } from "./theme-preference";

/** Island: switches between the dark and light themes and remembers the choice. */
export default function ThemeToggle() {
  const root = document.documentElement;
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  const [theme, setTheme] = createSignal<ColorTheme>(currentTheme(root, { prefersLight }));

  const toggle = () => {
    const nextTheme: ColorTheme = theme() === "dark" ? "light" : "dark";
    applyTheme(root, nextTheme);
    storeTheme(localStorage, nextTheme);
    setTheme(nextTheme);
  };

  return <ThemeToggleButton pressed={theme() === "dark"} onClick={toggle} />;
}
