import { slugifyWithCounter } from "@sindresorhus/slugify";
import { parse } from "acorn";
import type { Element, Root } from "hast";
import { toString as textOf } from "hast-util-to-string";
import type { MdxjsEsm } from "mdast-util-mdxjs-esm";
import { visit } from "unist-util-visit";

import type { Heading, HeadingLevel } from "../../modules/content/domain/document";

type EstreeProgram = NonNullable<NonNullable<MdxjsEsm["data"]>["estree"]>;

const HEADING_TAG = /^h([1-6])$/;

function headingLevelOf(element: Element): HeadingLevel | undefined {
  const match = HEADING_TAG.exec(element.tagName);
  return match ? (Number(match[1]) as HeadingLevel) : undefined;
}

/** Builds an `export const <name> = <value>` statement understood by the MDX compiler. */
function exportConst(name: string, value: unknown): MdxjsEsm {
  const code = `export const ${name} = ${JSON.stringify(value)};`;
  // acorn emits a standard ESTree program; only its TypeScript typings differ from estree-jsx.
  const estree = parse(code, {
    ecmaVersion: "latest",
    sourceType: "module",
  }) as unknown as EstreeProgram;

  return { type: "mdxjsEsm", value: code, data: { estree } };
}

/**
 * Gives every Markdown heading a stable anchor id and exports the list of
 * headings as `export const headings`, used to build the table of contents.
 */
export function rehypeHeadings() {
  return (tree: Root): void => {
    const slugify = slugifyWithCounter();
    const headings: Heading[] = [];

    visit(tree, "element", (element) => {
      const level = headingLevelOf(element);
      if (level === undefined) return;

      const text = textOf(element).trim();
      const id = slugify(text);
      element.properties.id = id;
      headings.push({ id, text, level });
    });

    tree.children.unshift(exportConst("headings", headings));
  };
}
