import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ThemeToggle from "./ThemeToggle";
import { readStoredTheme } from "./theme-preference";

const root = document.documentElement;

function preferLightScheme(prefersLight: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: prefersLight && query.includes("light"),
  }));
}

beforeEach(() => preferLightScheme(false));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete root.dataset.theme;
});

describe("ThemeToggle", () => {
  test("is a toggle button named after the dark theme", () => {
    render(() => <ThemeToggle />);

    expect(screen.getByRole("button", { name: "Thème sombre" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("reflects the light system preference", () => {
    preferLightScheme(true);
    render(() => <ThemeToggle />);

    expect(screen.getByRole("button", { name: "Thème sombre" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("switches to the light theme and remembers the choice", () => {
    render(() => <ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Thème sombre" }));

    expect(root.dataset.theme).toBe("light");
    expect(readStoredTheme(localStorage)).toBe("light");
    expect(screen.getByRole("button", { name: "Thème sombre" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("switches back to the dark theme", () => {
    root.dataset.theme = "light";
    render(() => <ThemeToggle />);

    fireEvent.click(screen.getByRole("button", { name: "Thème sombre" }));

    expect(root.dataset.theme).toBe("dark");
  });

  test("shares its action with the server fallback", () => {
    render(() => <ThemeToggle />);

    expect(screen.getByRole("button")).toHaveAttribute("data-island-action", "toggle-theme");
  });
});
