import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { createColorResolver } from "./color-resolver";
import { contrastRatio } from "./contrast-ratio";
import { parseDesignTokens } from "./parse-design-tokens";

/**
 * Guards RGAA criteria 3.2 (text contrast, 4.5:1) and 3.3 (interface components, 3:1)
 * on the real design system, for every theme.
 */
const tokens = parseDesignTokens(
  JSON.parse(readFileSync(new URL("../../../design/tokens.json", import.meta.url), "utf8")),
);
const resolveColor = createColorResolver(tokens.colors);

const TEXT_CONTRAST = 4.5;
const COMPONENT_CONTRAST = 3;

const BACKGROUNDS = ["bg", "surface", "surface-raised", "surface-sunken"];
const TEXT_ON_BACKGROUNDS = [
  "ink",
  "ink-muted",
  "ink-subtle",
  "accent-ink",
  "bone-ink",
  "hot",
  "danger",
  "cat-language",
  "cat-tech",
  "cat-tool",
  "cat-cert",
  "cat-concept",
];
const COMPONENTS_ON_BACKGROUNDS = ["line-control", "focus-ring"];
const SOFT_BACKGROUNDS = [
  "accent-soft",
  "bone-soft",
  "hot-soft",
  "danger-soft",
  "cat-language-soft",
  "cat-tech-soft",
  "cat-tool-soft",
  "cat-cert-soft",
  "cat-concept-soft",
];
const SYNTAX_TOKENS = [
  "syn-keyword",
  "syn-string",
  "syn-function",
  "syn-type",
  "syn-number",
  "syn-comment",
  "syn-plain",
];
/** On highlighted lines (accent-soft), comments are shown in ink-muted (see code.css). */
const HIGHLIGHTED_LINE_TOKENS = [
  ...SYNTAX_TOKENS.filter((token) => token !== "syn-comment"),
  "ink-muted",
];

/** Callout levels: label color on its soft background, body text in ink. */
const CALLOUT_LEVELS = ["info", "tip", "warning", "question", "danger"];

const DEDICATED_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["on-accent", "accent"],
  ["on-bone", "bone"],
  ["accent-ink", "accent-soft"],
  ["bone-ink", "bone-soft"],
  ["hot", "hot-soft"],
  ["danger", "danger-soft"],
  ["cat-language", "cat-language-soft"],
  ["cat-tech", "cat-tech-soft"],
  ["cat-tool", "cat-tool-soft"],
  ["cat-cert", "cat-cert-soft"],
  ["cat-concept", "cat-concept-soft"],
];

function pairs(foregrounds: readonly string[], backgrounds: readonly string[]) {
  return foregrounds.flatMap((foreground) =>
    backgrounds.map((background) => [foreground, background] as const),
  );
}

describe.each(tokens.themes.map((theme) => theme.id))("%s theme", (themeId) => {
  const ratio = (foreground: string, background: string) =>
    contrastRatio(resolveColor(foreground, themeId), resolveColor(background, themeId));

  test.each([
    ...pairs(TEXT_ON_BACKGROUNDS, BACKGROUNDS),
    ...pairs(["ink"], SOFT_BACKGROUNDS),
    ...DEDICATED_PAIRS,
    ...pairs(SYNTAX_TOKENS, ["surface-sunken"]),
    ...CALLOUT_LEVELS.flatMap((level) => [
      [level, `${level}-soft`] as const,
      ["ink", `${level}-soft`] as const,
    ]),
    ...pairs(HIGHLIGHTED_LINE_TOKENS, ["accent-soft"]),
  ])("text %s on %s reaches 4.5:1", (foreground, background) => {
    expect(ratio(foreground, background)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  test.each(pairs(COMPONENTS_ON_BACKGROUNDS, BACKGROUNDS))(
    "component %s on %s reaches 3:1",
    (foreground, background) => {
      expect(ratio(foreground, background)).toBeGreaterThanOrEqual(COMPONENT_CONTRAST);
    },
  );
});
