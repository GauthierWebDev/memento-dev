import { ContentLink } from "./ContentLink";
import { ContentTable } from "./ContentTable";

/**
 * Components used by every MDX document, without import: Markdown elements
 * (`a`, `table`…) and the design system components available to authors.
 */
export const mdxComponents = {
  a: ContentLink,
  table: ContentTable,
};
