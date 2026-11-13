import { afterEach, describe, expect, test } from "vitest";
import {
  applyTheme,
  currentTheme,
  readStoredTheme,
  storeTheme,
  THEME_BOOTSTRAP_SCRIPT,
  THEME_STORAGE_KEY,
} from "./theme-preference";

const root = document.documentElement;

afterEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.js;
});

describe("stored theme", () => {
  test("is read back once stored", () => {
    storeTheme(localStorage, "light");

    expect(readStoredTheme(localStorage)).toBe("light");
  });

  test("ignores an unexpected stored value", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "sepia");

    expect(readStoredTheme(localStorage)).toBeUndefined();
  });

  test("does not fail when the storage is unavailable", () => {
    const blockedStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };

    expect(readStoredTheme(blockedStorage)).toBeUndefined();
    expect(() => storeTheme(blockedStorage, "dark")).not.toThrow();
  });
});

describe("currentTheme", () => {
  test("is the theme forced on the document", () => {
    applyTheme(root, "light");

    expect(currentTheme(root, { prefersLight: false })).toBe("light");
  });

  test("follows the system preference when no theme is forced", () => {
    expect(currentTheme(root, { prefersLight: true })).toBe("light");
    expect(currentTheme(root, { prefersLight: false })).toBe("dark");
  });
});

describe("THEME_BOOTSTRAP_SCRIPT", () => {
  const runBootstrap = () => new Function(THEME_BOOTSTRAP_SCRIPT)();

  test("applies the stored theme before the first paint", () => {
    storeTheme(localStorage, "light");

    runBootstrap();

    expect(root.dataset.theme).toBe("light");
  });

  test("leaves the system preference in charge when nothing is stored", () => {
    runBootstrap();

    expect(root.dataset.theme).toBeUndefined();
  });

  test("flags that JavaScript runs, to reveal controls that need it", () => {
    runBootstrap();

    expect(root).toHaveAttribute("data-js");
  });
});
