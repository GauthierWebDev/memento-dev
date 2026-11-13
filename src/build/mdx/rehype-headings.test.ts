import { evaluate } from "@mdx-js/mdx";
import { describe, expect, test } from "vitest";
import { rehypeHeadings } from "./rehype-headings";

/** Minimal JSX runtime: the tests only look at the module exports and the element ids. */
const renderedIds: string[] = [];

function recordElement(_type: unknown, props: Record<string, unknown>): null {
  if (typeof props.id === "string") renderedIds.push(props.id);
  return null;
}

const runtime = { Fragment: Symbol("Fragment"), jsx: recordElement, jsxs: recordElement };

async function compile(source: string) {
  renderedIds.length = 0;
  const module = await evaluate(source, { ...runtime, rehypePlugins: [rehypeHeadings] });
  (module.default as (props: object) => unknown)({});
  return module as typeof module & { headings: unknown };
}

describe("rehypeHeadings", () => {
  test("exports every heading with its id, text and level", async () => {
    const module = await compile("# Les hooks\n\n## Qu'est-ce qu'un hook ?\n\n### `useState`");

    expect(module.headings).toEqual([
      { id: "les-hooks", text: "Les hooks", level: 1 },
      { id: "qu-est-ce-qu-un-hook", text: "Qu'est-ce qu'un hook ?", level: 2 },
      { id: "use-state", text: "useState", level: 3 },
    ]);
  });

  test("sets the id on the rendered heading so that anchors work", async () => {
    await compile("## Prérequis");

    expect(renderedIds).toEqual(["prerequis"]);
  });

  test("drops the emoji from the id but keeps it in the text", async () => {
    const module = await compile("## 🎣 Qu'est-ce qu'un hook ?");

    expect(module.headings).toEqual([
      { id: "qu-est-ce-qu-un-hook", text: "🎣 Qu'est-ce qu'un hook ?", level: 2 },
    ]);
  });

  test("numbers the ids of headings sharing the same text", async () => {
    const module = await compile("## Exemple\n\n## Exemple");

    expect(module.headings).toEqual([
      { id: "exemple", text: "Exemple", level: 2 },
      { id: "exemple-2", text: "Exemple", level: 2 },
    ]);
  });

  test("restarts the numbering for every document", async () => {
    await compile("## Exemple");
    const module = await compile("## Exemple");

    expect(module.headings).toEqual([{ id: "exemple", text: "Exemple", level: 2 }]);
  });

  test("leaves headings written in JSX untouched, outside of the table of contents", async () => {
    const module = await compile('<h2 id="custom">Titre</h2>');

    expect(module.headings).toEqual([]);
    expect(renderedIds).toEqual(["custom"]);
  });
});
