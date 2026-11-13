import { describe, expect, test } from "vitest";
import { normalizeForSearch, search } from "./search";
import type { SearchDocument } from "./search-document";

const documents: SearchDocument[] = [
  {
    url: "/docs/react/hooks",
    title: "Les hooks de React",
    sections: [
      {
        id: "",
        heading: undefined,
        text: "Ça y est, on rentre dans le vif du sujet avec les hooks.",
      },
      {
        id: "use-effect",
        heading: "useEffect",
        text: "Le hook useEffect gère le cycle de vie d'un composant.",
      },
    ],
  },
  {
    url: "/docs/merise/mcd",
    title: "Le Modèle Conceptuel de Données",
    sections: [
      {
        id: "entites",
        heading: "Les entités",
        text: "Une entité regroupe des données : un musicien, un événement.",
      },
      {
        id: "cardinalites",
        heading: "Cardinalités",
        text: "Nombre d'occurrences minimum et maximum d'une entité.",
      },
    ],
  },
  {
    url: "/docs/javascript/dom",
    title: "La manipulation du DOM",
    sections: [
      {
        id: "evenements",
        heading: "Les événements",
        text: "On réagit au clic grâce aux écouteurs.",
      },
    ],
  },
];

describe("normalizeForSearch", () => {
  test("ignores case and accents", () => {
    expect(normalizeForSearch("Événement Cardinalité")).toBe("evenement cardinalite");
  });
});

describe("search", () => {
  test("finds the sections containing every term, accents and case aside", () => {
    const results = search(documents, "evenement entite");

    expect(results.map((result) => result.url)).toEqual(["/docs/merise/mcd#entites"]);
  });

  test("matches the beginning of words", () => {
    expect(search(documents, "cardin").map((result) => result.url)).toEqual([
      "/docs/merise/mcd#cardinalites",
    ]);
  });

  test("ranks a match in the title or a heading above a match in the text", () => {
    const results = search(documents, "hooks");

    expect(results[0]).toMatchObject({ url: "/docs/react/hooks", title: "Les hooks de React" });
  });

  test("links to the page itself for the text before the first heading", () => {
    expect(search(documents, "vif du sujet")[0]?.url).toBe("/docs/react/hooks");
  });

  test("gives the heading of the section and an excerpt around the match", () => {
    const [result] = search(documents, "cycle de vie");

    expect(result).toMatchObject({
      heading: "useEffect",
      excerpt: "Le hook useEffect gère le cycle de vie d'un composant.",
    });
  });

  test("shortens long excerpts around the first match", () => {
    const long = [
      {
        url: "/long",
        title: "Long",
        sections: [
          { id: "a", heading: "A", text: `${"avant ".repeat(40)}cible${" après".repeat(40)}` },
        ],
      },
    ];

    const excerpt = search(long, "cible")[0]?.excerpt ?? "";

    expect(excerpt).toContain("cible");
    expect(excerpt.startsWith("…")).toBe(true);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(162);
  });

  test("returns nothing for a query shorter than two characters", () => {
    expect(search(documents, "a")).toEqual([]);
  });

  test("limits the number of results", () => {
    expect(search(documents, "de", { limit: 2 })).toHaveLength(2);
  });
});
