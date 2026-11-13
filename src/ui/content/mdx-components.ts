import { CodeBlock } from "../code/CodeBlock";
import { CodeTabs } from "../code/CodeTabs";
import { Callout } from "./Callout";
import { ContentLink } from "./ContentLink";
import { ContentTable } from "./ContentTable";
import { Quiz } from "./Quiz";
import { Remember } from "./Remember";
import { ResourceCard, ResourceGrid } from "./ResourceCard";
import { Steps } from "./Steps";
import { Tab, Tabs } from "./Tabs";

/**
 * Components used by every MDX document, without import: Markdown elements
 * (`a`, `pre`, `table`) and the design system components available to authors.
 */
export const mdxComponents = {
  a: ContentLink,
  pre: CodeBlock,
  table: ContentTable,
  Callout,
  CodeTabs,
  Quiz,
  Remember,
  ResourceCard,
  ResourceGrid,
  Steps,
  Tab,
  Tabs,
};
