import type { JSX } from "solid-js";
import type { PageNavigation, TableOfContentsEntry } from "@/modules/content";
import { Breadcrumb } from "../navigation/Breadcrumb";
import { Pagination } from "../navigation/Pagination";
import { MenuButton, Sidebar } from "../navigation/Sidebar";
import { TableOfContents } from "../navigation/TableOfContents";

interface DocsLayoutProps {
  readonly navigation: PageNavigation;
  readonly tableOfContents: readonly TableOfContentsEntry[];
  readonly children: JSX.Element;
}

/** Documentation page: sidebar · content · table of contents (design system layout). */
export function DocsLayout(props: DocsLayoutProps) {
  return (
    <div class="md-docs">
      <div class="md-docs__bar">
        <MenuButton />
      </div>
      <Sidebar sections={props.navigation.sections} />
      <main id="contenu" tabindex="-1" class="md-docs__main">
        <Breadcrumb crumbs={props.navigation.breadcrumb} />
        {props.children}
        <Pagination previous={props.navigation.previous} next={props.navigation.next} />
      </main>
      <div class="md-docs__toc">
        <TableOfContents entries={props.tableOfContents} />
      </div>
    </div>
  );
}
