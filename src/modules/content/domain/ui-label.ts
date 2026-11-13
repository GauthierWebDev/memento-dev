const SKIN_TONE = "[\\u{1F3FB}-\\u{1F3FF}]";
const PICTOGRAPH = `(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)${SKIN_TONE}?`;
const JOINED_PICTOGRAPH = `\\u200D(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F?)${SKIN_TONE}?`;
const KEYCAP = "[0-9#*]\\uFE0F?\\u20E3";
const FLAG = "[\\u{1F1E6}-\\u{1F1FF}]{2}";

const EMOJI = new RegExp(`${KEYCAP}|${FLAG}|${PICTOGRAPH}(?:${JOINED_PICTOGRAPH})*`, "gu");

/**
 * Emoji are part of the editorial voice of the articles, but never appear in the
 * interface (navigation, table of contents, titles, search results).
 */
export function toUiLabel(text: string): string {
  return text.replace(EMOJI, " ").replace(/\s+/g, " ").trim();
}
