import { Island } from "../islands/Island";
import { ThemeToggleButton } from "./ThemeToggleButton";

/** Server side of the theme toggle: hidden without JavaScript, live on first interaction. */
export function ThemeToggleIsland() {
  return (
    <Island name="theme-toggle" props={{}} requiresJavaScript>
      <ThemeToggleButton />
    </Island>
  );
}
