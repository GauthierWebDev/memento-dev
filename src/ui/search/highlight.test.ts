import { describe, expect, test } from "vitest";
import { highlightTerms } from "./highlight";

describe("highlightTerms", () => {
  test("marks the words starting with a term of the query, accents aside", () => {
    expect(highlightTerms("Le cycle de vie des événements", "evene cycle")).toEqual([
      { text: "Le ", isMatch: false },
      { text: "cycle", isMatch: true },
      { text: " de vie des ", isMatch: false },
      { text: "événe", isMatch: true },
      { text: "ments", isMatch: false },
    ]);
  });

  test("leaves a text without match whole", () => {
    expect(highlightTerms("Rien ici", "hook")).toEqual([{ text: "Rien ici", isMatch: false }]);
  });

  test("ignores terms shorter than two characters", () => {
    expect(highlightTerms("a b c", "a")).toEqual([{ text: "a b c", isMatch: false }]);
  });
});
