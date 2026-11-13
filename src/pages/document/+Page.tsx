import { Dynamic, NoHydration } from "solid-js/web";
import { usePageContext } from "vike-solid/usePageContext";
import type { DocumentPageContext } from "./document-page-context";

export default function Page() {
  const { documentPage } = usePageContext() as DocumentPageContext;

  // HTML-only page: no hydration keys in the markup.
  return (
    <NoHydration>
      <article>
        <h1 class="font-display text-h1 text-ink">{documentPage.document.title}</h1>
        <Dynamic component={documentPage.document.body} />
      </article>
    </NoHydration>
  );
}
