import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import { describe, expect, test } from "vitest";
import { rehypeHeadings } from "./rehype-headings";
import { rehypeTextSections } from "./rehype-text-sections";

const runtime = { Fragment: Symbol("Fragment"), jsx: () => null, jsxs: () => null };

async function textSectionsOf(source: string) {
  const module = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeHeadings, rehypeTextSections],
  });
  return module.textSections;
}

describe("rehypeTextSections", () => {
  test("splits the plain text of the document at its level-two and level-three headings", async () => {
    expect(
      await textSectionsOf(
        "Intro du *document*.\n\n## Première\n\nTexte un.\n\n### Sous-partie\n\nTexte deux.",
      ),
    ).toEqual([
      { id: "", heading: undefined, text: "Intro du document." },
      { id: "premiere", heading: "Première", text: "Texte un." },
      { id: "sous-partie", heading: "Sous-partie", text: "Texte deux." },
    ]);
  });

  test("leaves code blocks out, as they are not searched", async () => {
    expect(
      await textSectionsOf("## Code\n\nAvant.\n\n```js\nconst secret = 1;\n```\n\nAprès."),
    ).toEqual([{ id: "code", heading: "Code", text: "Avant. Après." }]);
  });

  test("keeps the text of components such as callouts", async () => {
    expect(
      await textSectionsOf('## Partie\n\n<Callout title="Astuce">Un conseil.</Callout>'),
    ).toEqual([{ id: "partie", heading: "Partie", text: "Un conseil." }]);
  });

  test("omits an empty introduction", async () => {
    expect(await textSectionsOf("## Seule\n\nTexte.")).toEqual([
      { id: "seule", heading: "Seule", text: "Texte." },
    ]);
  });
});
