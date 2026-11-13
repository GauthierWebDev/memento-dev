import { slugifyWithCounter } from "@sindresorhus/slugify";
import type { Element, Root } from "hast";
import { toString as textOf } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import type { Heading, HeadingLevel } from "../../modules/content/domain/document";
import { esmNode } from "./estree-nodes";

const HEADING_TAG = /^h([1-6])$/;

function headingLevelOf(element: Element): HeadingLevel | undefined {
  const match = HEADING_TAG.exec(element.tagName);
  return match ? (Number(match[1]) as HeadingLevel) : undefined;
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

    tree.children.unshift(esmNode(`export const headings = ${JSON.stringify(headings)};`));
  };
}
