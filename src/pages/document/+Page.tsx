import { Dynamic, NoHydration } from "solid-js/web";
import { usePageContext } from "vike-solid/usePageContext";
import { mdxComponents } from "@/ui/content/mdx-components";
import type { DocumentPageContext } from "./document-page-context";

export default function Page() {
  const { documentPage } = usePageContext() as DocumentPageContext;

  // HTML-only page: no hydration keys in the markup.
  return (
    <NoHydration>
      <article class="md-prose">
        <h1>{documentPage.document.title}</h1>
        <Dynamic component={documentPage.document.body} components={mdxComponents} />
      </article>
    </NoHydration>
  );
}
