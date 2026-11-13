import * as v from "valibot";
import type { DesignTokens, Theme, ThemedValue } from "./design-tokens";

const TokenNameSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/));
const RawThemedValueSchema = v.union([v.string(), v.record(v.string(), v.string())]);
const CssLengthSchema = v.union([v.string(), v.pipe(v.number(), v.transform(String))]);

const ScalarTokenSchema = v.object({ name: TokenNameSchema, value: CssLengthSchema });
const ThemedTokenSchema = v.object({ name: TokenNameSchema, value: RawThemedValueSchema });

const ScalarFamilySchema = v.object({ tokens: v.array(ScalarTokenSchema) });
const ThemedFamilySchema = v.object({ tokens: v.array(ThemedTokenSchema) });

const DesignTokensSourceSchema = v.object({
  name: v.string(),
  color: v.object({
    themes: v.pipe(
      v.array(v.object({ id: TokenNameSchema, name: v.string() })),
      v.minLength(1, "At least one theme is required."),
    ),
    tokens: v.array(ThemedTokenSchema),
  }),
  type: v.object({
    families: v.record(v.string(), v.string()),
    groups: v.array(
      v.object({
        styles: v.array(
          v.object({
            name: TokenNameSchema,
            fontSize: CssLengthSchema,
            lineHeight: CssLengthSchema,
            fontWeight: v.number(),
            letterSpacing: v.optional(v.string()),
          }),
        ),
      }),
    ),
  }),
  spacing: ScalarFamilySchema,
  radius: ScalarFamilySchema,
  shadow: v.optional(ThemedFamilySchema, { tokens: [] }),
  layout: v.optional(ScalarFamilySchema, { tokens: [] }),
});

type RawThemedValue = v.InferOutput<typeof RawThemedValueSchema>;

/** Declines a raw value for every theme: missing themes inherit the first theme's value. */
function normalizeThemedValue(
  rawValue: RawThemedValue,
  themes: readonly Theme[],
  tokenName: string,
): ThemedValue {
  const defaultThemeId = (themes[0] as Theme).id;
  const valuesByTheme = typeof rawValue === "string" ? { [defaultThemeId]: rawValue } : rawValue;
  const defaultValue = valuesByTheme[defaultThemeId];

  if (defaultValue === undefined) {
    throw new Error(`Token "${tokenName}" has no value for the default theme "${defaultThemeId}".`);
  }

  return Object.fromEntries(
    themes.map((theme) => [theme.id, valuesByTheme[theme.id] ?? defaultValue]),
  );
}

function assertUniqueNames(names: readonly string[]): void {
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) throw new Error(`Token "${name}" is declared more than once.`);
    seen.add(name);
  }
}

/** Validates the design system `tokens.json` and normalizes it into {@link DesignTokens}. */
export function parseDesignTokens(source: unknown): DesignTokens {
  const result = v.safeParse(DesignTokensSourceSchema, source);
  if (!result.success) {
    throw new Error(`Invalid design tokens: ${v.summarize(result.issues)}`);
  }

  const { name, color, type, spacing, radius, shadow, layout } = result.output;
  const themes = color.themes;

  assertUniqueNames(
    [color.tokens, spacing.tokens, radius.tokens, shadow.tokens, layout.tokens].flatMap((tokens) =>
      tokens.map((token) => token.name),
    ),
  );

  return {
    name,
    themes,
    colors: color.tokens.map((token) => ({
      name: token.name,
      value: normalizeThemedValue(token.value, themes, token.name),
    })),
    fontFamilies: type.families,
    textStyles: type.groups.flatMap((group) =>
      group.styles.map(({ letterSpacing, ...style }) =>
        letterSpacing === undefined ? style : { ...style, letterSpacing },
      ),
    ),
    spacing: spacing.tokens,
    radius: radius.tokens,
    shadows: shadow.tokens.map((token) => ({
      name: token.name,
      value: normalizeThemedValue(token.value, themes, token.name),
    })),
    layout: layout.tokens,
  };
}
