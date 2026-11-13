import { describe, expect, test } from "vitest";
import type { DesignTokens } from "./design-tokens";
import { renderThemeCss } from "./render-theme-css";

const tokens: DesignTokens = {
  name: "Test",
  themes: [
    { id: "dark", name: "Dark" },
    { id: "light", name: "Light" },
  ],
  colors: [
    { name: "bg", value: { dark: "#000000", light: "#ffffff" } },
    { name: "info", value: { dark: "{bg}", light: "{bg}" } },
  ],
  fontFamilies: { sans: '"Instrument Sans", sans-serif' },
  textStyles: [
    { name: "body", fontSize: "16px", lineHeight: "27px", fontWeight: 400 },
    {
      name: "eyebrow",
      fontSize: "11px",
      lineHeight: "16px",
      fontWeight: 650,
      letterSpacing: "0.09em",
    },
  ],
  spacing: [{ name: "space-5", value: "24px" }],
  radius: [{ name: "radius-sm", value: "6px" }],
  shadows: [{ name: "shadow-pop", value: { dark: "0 0 1px #000", light: "0 0 1px #ddd" } }],
  layout: [
    { name: "layout-content", value: "760px" },
    { name: "layout-header", value: "60px" },
  ],
};

function render(): string {
  return renderThemeCss(tokens, { source: "design/tokens.json" });
}

function blockOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`No block for ${selector}`);
  return css.slice(start, css.indexOf("}", start) + 1);
}

describe("renderThemeCss", () => {
  test("starts with a generated-file notice naming its source", () => {
    expect(render().split("\n")[0]).toBe(
      "/* Test — generated from design/tokens.json. Do not edit. */",
    );
  });

  describe("Tailwind theme", () => {
    test("replaces the default palette by the design system colors", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--color-*: initial;");
      expect(theme).toContain("--color-bg: var(--md-bg);");
      expect(theme).toContain("--color-info: var(--md-info);");
    });

    test("declares the font families", () => {
      expect(blockOf(render(), "@theme inline")).toContain(
        '--font-sans: "Instrument Sans", sans-serif;',
      );
    });

    test("declares each text style with its line height, weight and letter spacing", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--text-*: initial;");
      expect(theme).toContain("--text-body: 16px;");
      expect(theme).toContain("--text-body--line-height: 27px;");
      expect(theme).toContain("--text-body--font-weight: 400;");
      expect(theme).not.toContain("--text-body--letter-spacing");
      expect(theme).toContain("--text-eyebrow--letter-spacing: 0.09em;");
    });

    test("maps the spacing steps on the numeric spacing scale", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--spacing-*: initial;");
      expect(theme).toContain("--spacing-5: 24px;");
    });

    test("keeps a zero spacing step for resets such as mt-0", () => {
      expect(blockOf(render(), "@theme inline")).toContain("--spacing-0: 0px;");
    });

    test("declares the radii without the family prefix", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--radius-*: initial;");
      expect(theme).toContain("--radius-sm: 6px;");
    });

    test("exposes layout dimensions as containers and spacing", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--container-content: 760px;");
      expect(theme).toContain("--spacing-header: 60px;");
    });

    test("binds themed shadows to their runtime variable", () => {
      const theme = blockOf(render(), "@theme inline");

      expect(theme).toContain("--shadow-*: initial;");
      expect(theme).toContain("--shadow-pop: var(--md-shadow-pop);");
    });
  });

  describe("runtime themes", () => {
    test("applies the first theme by default", () => {
      const root = blockOf(render(), ":root");

      expect(root).toContain("color-scheme: dark;");
      expect(root).toContain("--md-bg: #000000;");
      expect(root).toContain("--md-shadow-pop: 0 0 1px #000;");
    });

    test("keeps aliases as references to the aliased variable", () => {
      expect(blockOf(render(), ":root")).toContain("--md-info: var(--md-bg);");
    });

    test("lets an explicit data-theme attribute select any theme", () => {
      const css = render();

      expect(blockOf(css, ':root[data-theme="dark"]')).toContain("--md-bg: #000000;");
      expect(blockOf(css, ':root[data-theme="light"]')).toContain("--md-bg: #ffffff;");
    });

    test("follows the operating system preference when no theme is chosen", () => {
      const css = render();
      const mediaStart = css.indexOf("@media (prefers-color-scheme: light)");

      expect(mediaStart).toBeGreaterThan(-1);
      expect(blockOf(css.slice(mediaStart), ":root:not([data-theme])")).toContain(
        "--md-bg: #ffffff;",
      );
    });
  });

  test("rejects tokens whose aliases cannot be resolved", () => {
    const broken: DesignTokens = {
      ...tokens,
      colors: [{ name: "info", value: { dark: "{ghost}", light: "{ghost}" } }],
    };

    expect(() => renderThemeCss(broken, { source: "x" })).toThrow(/ghost/);
  });
});
