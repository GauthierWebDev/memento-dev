import type { Root, RootContent } from "hast";
import type { TextSection } from "../../modules/content/domain/document";
import { esmNode } from "./estree-nodes";

const SECTION_HEADINGS = new Set(["h2", "h3"]);
const SKIPPED_ELEMENTS = new Set(["pre", "script", "style"]);

type AnyNode = Root | RootContent;

/** Plain text of a node, code blocks excluded. */
function plainText(node: AnyNode): string {
  if (node.type === "text") return node.value;
  if (node.type === "element" && SKIPPED_ELEMENTS.has(node.tagName)) return "";
  if (!("children" in node)) return "";
  return (node.children as AnyNode[]).map(plainText).join(" ");
}

function collapse(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?)])/g, "$1")
    .trim();
}

/**
 * Exports the plain text of the document split at its level-two and level-three
 * headings (`export const textSections`), for the search index. Runs after
 * rehypeHeadings, which gives the headings their ids.
 */
export function rehypeTextSections() {
  return (tree: Root): void => {
    const sections: { id: string; heading: string | undefined; parts: string[] }[] = [
      { id: "", heading: undefined, parts: [] },
    ];

    for (const node of tree.children) {
      if (node.type === "element" && SECTION_HEADINGS.has(node.tagName)) {
        sections.push({
          id: String(node.properties.id ?? ""),
          heading: collapse(plainText(node)),
          parts: [],
        });
        continue;
      }
      sections.at(-1)?.parts.push(plainText(node));
    }

    const textSections: TextSection[] = sections
      .map(({ id, heading, parts }) => ({ id, heading, text: collapse(parts.join(" ")) }))
      .filter((section) => section.heading !== undefined || section.text !== "");

    tree.children.push(esmNode(`export const textSections = ${JSON.stringify(textSections)};`));
  };
}
