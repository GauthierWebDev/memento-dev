import { normalizeForSearch } from "@/modules/search/client";

export interface HighlightedPart {
  readonly text: string;
  readonly isMatch: boolean;
}

const MINIMUM_TERM_LENGTH = 2;

/** Splits a text into the parts matching the query terms (at word starts) and the others. */
export function highlightTerms(text: string, query: string): HighlightedPart[] {
  const terms = normalizeForSearch(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length >= MINIMUM_TERM_LENGTH);
  if (terms.length === 0) return [{ text, isMatch: false }];

  const normalized = normalizeForSearch(text);
  const matched = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
      "gu",
    );
    for (const match of normalized.matchAll(pattern)) {
      matched.fill(true, match.index, match.index + term.length);
    }
  }

  const parts: HighlightedPart[] = [];
  for (let index = 0; index < text.length; index++) {
    const isMatch = matched[index] ?? false;
    const last = parts.at(-1);
    if (last?.isMatch === isMatch)
      parts[parts.length - 1] = { text: last.text + text[index], isMatch };
    else parts.push({ text: text[index] ?? "", isMatch });
  }
  return parts;
}
