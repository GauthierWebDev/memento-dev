import type { SearchDocument, SearchResult, SearchSection } from "./search-document";

const MINIMUM_TERM_LENGTH = 2;
const DEFAULT_LIMIT = 10;
const EXCERPT_BEFORE = 60;
const EXCERPT_AFTER = 100;
const SCORES = { title: 10, heading: 5, text: 1 } as const;

/** Lower case without accents; keeps the length of NFC text, so that indexes still match. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches a term at the beginning of a word. */
function wordStart(term: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}`, "u");
}

function excerptOf(text: string, matchers: readonly RegExp[]): string {
  const normalized = normalizeForSearch(text);
  const positions = matchers
    .map((matcher) => matcher.exec(normalized)?.index)
    .filter((index): index is number => index !== undefined);
  const position = positions.length ? Math.min(...positions) : 0;

  const start = Math.max(0, position - EXCERPT_BEFORE);
  const end = Math.min(text.length, position + EXCERPT_AFTER);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

interface ScoredResult extends SearchResult {
  readonly score: number;
  readonly order: number;
}

function sectionUrl(document: SearchDocument, section: SearchSection): string {
  return section.id ? `${document.url}#${section.id}` : document.url;
}

/**
 * Sections containing every term of the query (at the beginning of a word, case
 * and accents aside), the best first: title, then heading, then text matches.
 */
export function search(
  documents: readonly SearchDocument[],
  query: string,
  options: { limit?: number } = {},
): SearchResult[] {
  const terms = normalizeForSearch(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length >= MINIMUM_TERM_LENGTH);
  if (terms.length === 0) return [];

  const matchers = terms.map(wordStart);
  const results: ScoredResult[] = [];
  let order = 0;

  for (const document of documents) {
    const title = normalizeForSearch(document.title);
    let hasContentResult = false;

    for (const section of document.sections) {
      const heading = normalizeForSearch(section.heading ?? "");
      const text = normalizeForSearch(section.text);
      const inContent = matchers.map((matcher) => matcher.test(heading) || matcher.test(text));
      const inTitle = matchers.map((matcher) => matcher.test(title));
      const everyTermFound = inContent.every((found, index) => found || inTitle[index]);
      // A section is a result for its own content; title-only matches are handled below.
      if (!(everyTermFound && inContent.some(Boolean))) continue;

      hasContentResult = true;
      const score = matchers.reduce(
        (total, matcher, index) =>
          total +
          (inTitle[index] ? SCORES.title : 0) +
          (matcher.test(heading) ? SCORES.heading : 0) +
          (matcher.test(text) ? SCORES.text : 0),
        0,
      );
      results.push({
        url: sectionUrl(document, section),
        title: document.title,
        heading: section.heading,
        excerpt: excerptOf(section.text, matchers),
        score,
        order: order++,
      });
    }

    // A document whose title alone matches is listed once, from its beginning.
    if (!hasContentResult && matchers.every((matcher) => matcher.test(title))) {
      results.push({
        url: document.url,
        title: document.title,
        heading: undefined,
        excerpt: excerptOf(document.sections[0]?.text ?? "", []),
        score: SCORES.title * matchers.length,
        order: order++,
      });
    }
  }

  return results
    .sort((first, second) => second.score - first.score || first.order - second.order)
    .slice(0, options.limit ?? DEFAULT_LIMIT)
    .map(({ score: _score, order: _order, ...result }) => result);
}
