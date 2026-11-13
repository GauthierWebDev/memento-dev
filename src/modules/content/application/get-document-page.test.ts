import { describe, expect, test } from "vitest";
import type { Document } from "../domain/document";
import { InMemoryDocumentRepository } from "../infrastructure/in-memory-document-repository";
import { createGetDocumentPage } from "./get-document-page";

const hooks: Document<string> = {
  slug: "docs/react/hooks",
  title: "🎣 Les hooks de React",
  description: "Gérer le state et le cycle de vie.",
  tags: ["React"],
  headings: [
    { id: "quest-ce-quun-hook", text: "🎣 Qu'est-ce qu'un hook ?", level: 2 },
    { id: "use-state", text: "useState", level: 3 },
  ],
  body: "<p>…</p>",
};

const getDocumentPage = createGetDocumentPage({
  repository: new InMemoryDocumentRepository([hooks]),
});

describe("getDocumentPage", () => {
  test("finds the document matching the URL path", async () => {
    const page = await getDocumentPage("/docs/react/hooks/");

    expect(page?.document).toBe(hooks);
  });

  test("gives an interface title without emoji", async () => {
    const page = await getDocumentPage("/docs/react/hooks");

    expect(page?.title).toBe("Les hooks de React");
  });

  test("builds the table of contents from the headings", async () => {
    const page = await getDocumentPage("/docs/react/hooks");

    expect(page?.tableOfContents).toEqual([
      {
        id: "quest-ce-quun-hook",
        label: "Qu'est-ce qu'un hook ?",
        children: [{ id: "use-state", label: "useState", children: [] }],
      },
    ]);
  });

  test("returns undefined when no document matches", async () => {
    expect(await getDocumentPage("/docs/vue")).toBeUndefined();
  });
});
