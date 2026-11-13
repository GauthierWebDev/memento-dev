import { Dynamic, NoHydration } from "solid-js/web";
import { usePageContext } from "vike-solid/usePageContext";
import { mdxComponents } from "@/ui/content/mdx-components";
import { DocsLayout } from "@/ui/layout/DocsLayout";
import type { DocumentPageContext } from "./document-page-context";

export default function Page() {
  const { documentPage, pageNavigation } = usePageContext() as DocumentPageContext;

  // HTML-only page: no hydration keys in the markup.
  return (
    <NoHydration>
      <DocsLayout navigation={pageNavigation} tableOfContents={documentPage.tableOfContents}>
        <article class="md-prose">
          <h1>{documentPage.document.title}</h1>
          <Dynamic component={documentPage.document.body} components={mdxComponents} />
        </article>
      </DocsLayout>
    </NoHydration>
  );
}
