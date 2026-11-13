/**
 * Speculation rules: a page is prefetched when the pointer rests on a link to
 * it, so that the next document is ready by the click. Prefetch only, not
 * prerender, so that no script (analytics included) runs for an unvisited page.
 */
export const SPECULATION_RULES = JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          { not: { href_matches: ["/downloads/*", "/*.json", "/*.xml"] } },
        ],
      },
      eagerness: "moderate",
    },
  ],
});
