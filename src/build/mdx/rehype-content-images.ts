import type { Root } from "hast";
import type { MdxJsxTextElementHast } from "mdast-util-mdx-jsx";
import { visit } from "unist-util-visit";
import { esmNode, expressionAttribute } from "./estree-nodes";

export interface ContentImagesOptions {
  /** Widths generated for every image, in pixels; never larger than the original. */
  readonly widths: readonly number[];
  /** Component rendering a resolved image, imported by default from `source`. */
  readonly component: { readonly name: string; readonly source: string };
}

const LOCAL_SOURCE = /^\.{1,2}\//;

/**
 * Replaces Markdown images stored next to the document (`./image.png`) by the
 * content image component, fed with build-time resized WebP variants.
 */
export function rehypeContentImages(options: ContentImagesOptions) {
  const query = `w=${options.widths.join(";")}&format=webp&as=img`;

  return (tree: Root): void => {
    const importedSources = new Map<string, string>();

    visit(tree, "element", (element, index, parent) => {
      const source = element.properties.src;
      if (element.tagName !== "img" || typeof source !== "string") return;
      if (!LOCAL_SOURCE.test(source) || !parent || index === undefined) return;

      let identifier = importedSources.get(source);
      if (!identifier) {
        identifier = `__contentImage${importedSources.size}`;
        importedSources.set(source, identifier);
      }

      const replacement: MdxJsxTextElementHast = {
        type: "mdxJsxTextElement",
        name: options.component.name,
        attributes: [
          expressionAttribute("image", identifier),
          { type: "mdxJsxAttribute", name: "alt", value: String(element.properties.alt ?? "") },
        ],
        children: [],
      };
      parent.children[index] = replacement;
    });

    if (importedSources.size === 0) return;

    tree.children.unshift(
      esmNode(`import ${options.component.name} from "${options.component.source}";`),
      ...[...importedSources].map(([source, identifier]) =>
        esmNode(`import ${identifier} from "${source}?${query}";`),
      ),
    );
  };
}
