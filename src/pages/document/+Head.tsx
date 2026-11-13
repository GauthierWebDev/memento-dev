import { For, Show } from "solid-js";
import { usePageContext } from "vike-solid/usePageContext";
import { buildPageMetadata, MEMENTO_DEV, serializeJsonLd } from "@/modules/seo";
import type { DocumentPageContext } from "./document-page-context";

/** SEO tags of a document; title and description are set by +title and +description. */
export default function Head() {
  const { documentPage, pageNavigation, urlPathname } = usePageContext() as DocumentPageContext;
  const { document } = documentPage;
  const metadata = buildPageMetadata(MEMENTO_DEV, {
    urlPath: urlPathname,
    title: documentPage.title,
    description: document.description,
    image: document.image,
    updatedAt: document.updatedAt,
    breadcrumb: pageNavigation.breadcrumb,
  });

  return (
    <>
      <link rel="canonical" href={metadata.canonicalUrl} />
      <meta property="og:type" content={metadata.openGraph.type} />
      <meta property="og:url" content={metadata.openGraph.url} />
      <meta property="og:site_name" content={metadata.openGraph.siteName} />
      <meta property="og:locale" content={metadata.openGraph.locale} />
      <meta property="og:image" content={metadata.openGraph.image} />
      {/* Sharing images are drawn at 1200 × 630 (design/og_maker.afphoto). */}
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <Show when={metadata.openGraph.modifiedTime}>
        {(modifiedTime) => <meta property="article:modified_time" content={modifiedTime()} />}
      </Show>
      <meta name="twitter:card" content="summary_large_image" />
      <For each={metadata.jsonLd}>
        {(data) => <script type="application/ld+json" innerHTML={serializeJsonLd(data)} />}
      </For>
    </>
  );
}
