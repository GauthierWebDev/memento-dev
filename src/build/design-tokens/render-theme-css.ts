import { createColorResolver, readColorAlias } from "./color-resolver";
import type { DesignTokens, Theme, ThemedToken } from "./design-tokens";

/** Prefix of the runtime custom properties holding themed values. */
const RUNTIME_PREFIX = "--md-";

const COLOR_SCHEMES = new Set(["light", "dark"]);

export interface RenderThemeCssOptions {
  /** Path of the source file, written in the generated-file notice. */
  readonly source: string;
}

function withoutPrefix(tokenName: string, prefix: string): string {
  return tokenName.startsWith(`${prefix}-`) ? tokenName.slice(prefix.length + 1) : tokenName;
}

function declaration(property: string, value: string): string {
  return `  ${property}: ${value};`;
}

function block(selector: string, declarations: readonly string[]): string {
  return [`${selector} {`, ...declarations, "}"].join("\n");
}

function indent(css: string): string {
  return css
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
}

function renderTailwindTheme(tokens: DesignTokens): string {
  return block("@theme inline", [
    declaration("--color-*", "initial"),
    ...tokens.colors.map((color) =>
      declaration(`--color-${color.name}`, `var(${RUNTIME_PREFIX}${color.name})`),
    ),
    ...Object.entries(tokens.fontFamilies).map(([family, stack]) =>
      declaration(`--font-${family}`, stack),
    ),
    declaration("--text-*", "initial"),
    ...tokens.textStyles.flatMap((style) => [
      declaration(`--text-${style.name}`, style.fontSize),
      declaration(`--text-${style.name}--line-height`, style.lineHeight),
      declaration(`--text-${style.name}--font-weight`, String(style.fontWeight)),
      ...(style.letterSpacing === undefined
        ? []
        : [declaration(`--text-${style.name}--letter-spacing`, style.letterSpacing)]),
    ]),
    declaration("--spacing-*", "initial"),
    declaration("--spacing-0", "0px"),
    ...tokens.spacing.map((step) =>
      declaration(`--spacing-${withoutPrefix(step.name, "space")}`, step.value),
    ),
    declaration("--radius-*", "initial"),
    ...tokens.radius.map((radius) =>
      declaration(`--radius-${withoutPrefix(radius.name, "radius")}`, radius.value),
    ),
    declaration("--shadow-*", "initial"),
    ...tokens.shadows.map((shadow) =>
      declaration(
        `--shadow-${withoutPrefix(shadow.name, "shadow")}`,
        `var(${RUNTIME_PREFIX}${shadow.name})`,
      ),
    ),
    ...tokens.layout.flatMap((dimension) => {
      const name = withoutPrefix(dimension.name, "layout");
      return [
        declaration(`--container-${name}`, dimension.value),
        declaration(`--spacing-${name}`, dimension.value),
      ];
    }),
  ]);
}

function runtimeValue(value: string): string {
  const aliasedName = readColorAlias(value);
  return aliasedName ? `var(${RUNTIME_PREFIX}${aliasedName})` : value;
}

function renderThemeDeclarations(tokens: DesignTokens, theme: Theme): string[] {
  const themedTokens: readonly ThemedToken[] = [...tokens.colors, ...tokens.shadows];

  return [
    ...(COLOR_SCHEMES.has(theme.id) ? [declaration("color-scheme", theme.id)] : []),
    ...themedTokens.map((token) =>
      declaration(`${RUNTIME_PREFIX}${token.name}`, runtimeValue(token.value[theme.id] as string)),
    ),
  ];
}

function renderRuntimeThemes(tokens: DesignTokens): string[] {
  const [defaultTheme, ...alternativeThemes] = tokens.themes as [Theme, ...Theme[]];

  return [
    block(":root", renderThemeDeclarations(tokens, defaultTheme)),
    ...tokens.themes.map((theme) =>
      block(`:root[data-theme="${theme.id}"]`, renderThemeDeclarations(tokens, theme)),
    ),
    ...alternativeThemes
      .filter((theme) => COLOR_SCHEMES.has(theme.id))
      .map(
        (theme) =>
          `@media (prefers-color-scheme: ${theme.id}) {\n${indent(
            block(":root:not([data-theme])", renderThemeDeclarations(tokens, theme)),
          )}\n}`,
      ),
  ];
}

/** Fails fast when an alias points to a missing token or loops. */
function assertColorsResolve(tokens: DesignTokens): void {
  const resolveColor = createColorResolver(tokens.colors);
  for (const theme of tokens.themes) {
    for (const color of tokens.colors) resolveColor(color.name, theme.id);
  }
}

/**
 * Renders the design tokens as a Tailwind CSS v4 theme bound to runtime custom
 * properties, so that switching theme only swaps variables.
 */
export function renderThemeCss(tokens: DesignTokens, options: RenderThemeCssOptions): string {
  assertColorsResolve(tokens);

  return [
    `/* ${tokens.name} — generated from ${options.source}. Do not edit. */`,
    renderTailwindTheme(tokens),
    ...renderRuntimeThemes(tokens),
  ]
    .join("\n\n")
    .concat("\n");
}
