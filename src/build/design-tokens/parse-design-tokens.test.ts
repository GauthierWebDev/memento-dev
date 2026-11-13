import { describe, expect, test } from "vitest";
import { parseDesignTokens } from "./parse-design-tokens";

function buildSource(overrides: Record<string, unknown> = {}) {
  return {
    name: "Test",
    version: 1,
    color: {
      themes: [
        { id: "dark", name: "Dark" },
        { id: "light", name: "Light" },
      ],
      tokens: [
        { name: "bg", value: { dark: "#000000", light: "#ffffff" }, usage: "Page." },
        { name: "brand", value: "#c8f53c", usage: "Same in every theme." },
        { name: "ink", value: { dark: "#eeeeee" }, usage: "Light inherits dark." },
        { name: "info", value: { dark: "{brand}", light: "{brand}" }, usage: "Alias." },
      ],
    },
    type: {
      fonts: [],
      families: { sans: "Inter, sans-serif", mono: "monospace" },
      groups: [
        {
          name: "Text",
          family: "sans",
          styles: [
            { name: "body", fontSize: "16px", lineHeight: "27px", fontWeight: 400 },
            {
              name: "eyebrow",
              fontSize: "11px",
              lineHeight: "16px",
              fontWeight: 650,
              letterSpacing: "0.09em",
            },
          ],
        },
        {
          name: "Code",
          family: "mono",
          styles: [{ name: "code", fontSize: "14px", lineHeight: "23px", fontWeight: 400 }],
        },
      ],
    },
    spacing: { tokens: [{ name: "space-1", value: "4px", usage: "Tight." }] },
    radius: { tokens: [{ name: "radius-sm", value: "6px", usage: "Buttons." }] },
    shadow: {
      tokens: [{ name: "shadow-pop", value: { dark: "0 0 1px #000" }, usage: "Menus." }],
    },
    layout: { tokens: [{ name: "layout-content", value: "760px", usage: "Content." }] },
    ...overrides,
  };
}

describe("parseDesignTokens", () => {
  test("keeps the themes in their declared order, the first one being the default", () => {
    const tokens = parseDesignTokens(buildSource());

    expect(tokens.themes.map((theme) => theme.id)).toEqual(["dark", "light"]);
  });

  test("gives a single-value color the same value in every theme", () => {
    const tokens = parseDesignTokens(buildSource());

    expect(tokens.colors.find((color) => color.name === "brand")?.value).toEqual({
      dark: "#c8f53c",
      light: "#c8f53c",
    });
  });

  test("lets a theme without value inherit the value of the first theme", () => {
    const tokens = parseDesignTokens(buildSource());

    expect(tokens.colors.find((color) => color.name === "ink")?.value).toEqual({
      dark: "#eeeeee",
      light: "#eeeeee",
    });
  });

  test("flattens every typography group into text styles", () => {
    const tokens = parseDesignTokens(buildSource());

    expect(tokens.textStyles.map((style) => style.name)).toEqual(["body", "eyebrow", "code"]);
    expect(tokens.textStyles[1]).toMatchObject({ letterSpacing: "0.09em", fontWeight: 650 });
  });

  test("exposes font families, spacing, radius, shadows and layout", () => {
    const tokens = parseDesignTokens(buildSource());

    expect(tokens.fontFamilies).toEqual({ sans: "Inter, sans-serif", mono: "monospace" });
    expect(tokens.spacing).toEqual([{ name: "space-1", value: "4px" }]);
    expect(tokens.radius).toEqual([{ name: "radius-sm", value: "6px" }]);
    expect(tokens.shadows).toEqual([
      { name: "shadow-pop", value: { dark: "0 0 1px #000", light: "0 0 1px #000" } },
    ]);
    expect(tokens.layout).toEqual([{ name: "layout-content", value: "760px" }]);
  });

  test("treats the optional families as empty when they are missing", () => {
    const source = buildSource();
    const { shadow: _shadow, layout: _layout, ...withoutOptionalFamilies } = source;

    const tokens = parseDesignTokens(withoutOptionalFamilies);

    expect(tokens.shadows).toEqual([]);
    expect(tokens.layout).toEqual([]);
  });

  test("rejects a token name used twice across families", () => {
    const source = buildSource({
      radius: { tokens: [{ name: "space-1", value: "6px", usage: "Duplicate." }] },
    });

    expect(() => parseDesignTokens(source)).toThrow(/space-1.*more than once/);
  });

  test("rejects a source that does not match the design tokens format", () => {
    expect(() => parseDesignTokens({ name: "Broken" })).toThrow(/Invalid design tokens/);
  });
});
