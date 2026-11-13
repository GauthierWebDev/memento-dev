import { expect, test } from "vitest";
import { InMemoryDocumentRepository } from "../infrastructure/in-memory-document-repository";
import { createListDocumentTexts } from "./list-document-texts";

test("lists the interface title and the text sections of every document, without emoji", async () => {
  const listDocumentTexts = createListDocumentTexts({
    repository: new InMemoryDocumentRepository([
      {
        slug: "docs/react/hooks",
        title: "🎣 Les hooks de React",
        description: "…",
        tags: [],
        headings: [],
        textSections: [{ id: "use-effect", heading: "🔁 useEffect", text: "Le cycle de vie 😁 !" }],
        body: null,
      },
      { slug: "", title: "Accueil", description: "…", tags: [], headings: [], body: null },
    ]),
  });

  expect(await listDocumentTexts()).toEqual([
    {
      urlPath: "/docs/react/hooks",
      title: "Les hooks de React",
      sections: [{ id: "use-effect", heading: "useEffect", text: "Le cycle de vie !" }],
    },
    { urlPath: "/", title: "Accueil", sections: [] },
  ]);
});
