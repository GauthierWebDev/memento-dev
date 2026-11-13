import { describe, expect, test } from "vitest";
import { createColorResolver, readColorAlias } from "./color-resolver";
import type { ColorToken } from "./design-tokens";

const colors: ColorToken[] = [
  { name: "brand", value: { dark: "#c8f53c", light: "#3d5700" } },
  { name: "accent", value: { dark: "{brand}", light: "{brand}" } },
  { name: "focus", value: { dark: "{accent}", light: "#000000" } },
];

describe("readColorAlias", () => {
  test("returns the referenced token name", () => {
    expect(readColorAlias("{brand}")).toBe("brand");
  });

  test("returns undefined for a literal color", () => {
    expect(readColorAlias("#c8f53c")).toBeUndefined();
  });
});

describe("createColorResolver", () => {
  test("returns a literal color as is", () => {
    const resolveColor = createColorResolver(colors);

    expect(resolveColor("brand", "light")).toBe("#3d5700");
  });

  test("follows an alias chain within the requested theme", () => {
    const resolveColor = createColorResolver(colors);

    expect(resolveColor("focus", "dark")).toBe("#c8f53c");
    expect(resolveColor("focus", "light")).toBe("#000000");
  });

  test("rejects an unknown token", () => {
    const resolveColor = createColorResolver(colors);

    expect(() => resolveColor("missing", "dark")).toThrow(/Unknown color token "missing"/);
  });

  test("rejects an alias to an unknown token", () => {
    const resolveColor = createColorResolver([{ name: "info", value: { dark: "{ghost}" } }]);

    expect(() => resolveColor("info", "dark")).toThrow(/Unknown color token "ghost"/);
  });

  test("rejects a circular alias", () => {
    const resolveColor = createColorResolver([
      { name: "first", value: { dark: "{second}" } },
      { name: "second", value: { dark: "{first}" } },
    ]);

    expect(() => resolveColor("first", "dark")).toThrow(
      /Circular color alias: first → second → first/,
    );
  });
});
