import { expect, test, vi } from "vitest";
import { createGetSearchIndex } from "./get-search-index";

const texts = [
  {
    urlPath: "/docs/react",
    title: "React",
    sections: [{ id: "", heading: undefined, text: "Une bibliothèque." }],
  },
];

test("indexes every document under its URL", async () => {
  const getSearchIndex = createGetSearchIndex({ listDocumentTexts: async () => texts });

  expect(await getSearchIndex()).toEqual([
    {
      url: "/docs/react",
      title: "React",
      sections: [{ id: "", heading: undefined, text: "Une bibliothèque." }],
    },
  ]);
});

test("builds the index once", async () => {
  const listDocumentTexts = vi.fn(async () => texts);
  const getSearchIndex = createGetSearchIndex({ listDocumentTexts });

  await getSearchIndex();
  await getSearchIndex();

  expect(listDocumentTexts).toHaveBeenCalledOnce();
});
