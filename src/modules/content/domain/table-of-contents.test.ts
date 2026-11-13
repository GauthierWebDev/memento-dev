import { describe, expect, test } from "vitest";
import { buildTableOfContents } from "./table-of-contents";

describe("buildTableOfContents", () => {
  test("nests level-three headings under the previous level-two heading", () => {
    const tableOfContents = buildTableOfContents([
      { id: "intro", text: "Intro", level: 2 },
      { id: "details", text: "Détails", level: 3 },
      { id: "suite", text: "Suite", level: 2 },
    ]);

    expect(tableOfContents).toEqual([
      {
        id: "intro",
        label: "Intro",
        children: [{ id: "details", label: "Détails", children: [] }],
      },
      { id: "suite", label: "Suite", children: [] },
    ]);
  });

  test("keeps a level-three heading without parent at the top level", () => {
    expect(buildTableOfContents([{ id: "orphan", text: "Orphelin", level: 3 }])).toEqual([
      { id: "orphan", label: "Orphelin", children: [] },
    ]);
  });

  test("ignores the page title and headings deeper than level three", () => {
    expect(
      buildTableOfContents([
        { id: "title", text: "Titre", level: 1 },
        { id: "deep", text: "Profond", level: 4 },
      ]),
    ).toEqual([]);
  });

  test("uses interface labels, without emoji", () => {
    expect(buildTableOfContents([{ id: "hooks", text: "🎣 Les hooks", level: 2 }])).toEqual([
      { id: "hooks", label: "Les hooks", children: [] },
    ]);
  });
});
