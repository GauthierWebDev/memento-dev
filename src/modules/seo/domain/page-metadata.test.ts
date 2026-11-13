import { describe, expect, test } from "vitest";
import { buildPageMetadata, serializeJsonLd } from "./page-metadata";
import type { Site } from "./site";

const site: Site = {
  name: "Memento Dev",
  url: "https://memento-dev.fr",
  language: "fr",
  locale: "fr_FR",
  defaultImage: "/opengraph/default.png",
};

const hooks = {
  urlPath: "/docs/react/hooks",
  title: "Les hooks de React",
  description: "Gérer le state et le cycle de vie.",
  breadcrumb: [
    { label: "Accueil", href: "/" },
    { label: "React", href: "/docs/react" },
    { label: "Hooks", href: "/docs/react/hooks" },
  ],
};

describe("buildPageMetadata", () => {
  test("gives the absolute canonical URL of the page", () => {
    expect(buildPageMetadata(site, hooks).canonicalUrl).toBe(
      "https://memento-dev.fr/docs/react/hooks",
    );
  });

  test("describes a document as an article for social networks", () => {
    expect(buildPageMetadata(site, { ...hooks, updatedAt: "2026-11-13" }).openGraph).toEqual({
      type: "article",
      url: "https://memento-dev.fr/docs/react/hooks",
      siteName: "Memento Dev",
      locale: "fr_FR",
      image: "https://memento-dev.fr/opengraph/default.png",
      modifiedTime: "2026-11-13",
    });
  });

  test("prefers the sharing image of the page", () => {
    const metadata = buildPageMetadata(site, { ...hooks, image: "/opengraph/react.png" });

    expect(metadata.openGraph.image).toBe("https://memento-dev.fr/opengraph/react.png");
  });

  test("describes the home page as the website", () => {
    const metadata = buildPageMetadata(site, { ...hooks, urlPath: "/", breadcrumb: [] });

    expect(metadata.openGraph.type).toBe("website");
    expect(metadata.jsonLd).toEqual([
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Memento Dev",
        url: "https://memento-dev.fr/",
        inLanguage: "fr",
      },
    ]);
  });

  test("describes a document as a technical article within the website", () => {
    const [article] = buildPageMetadata(site, { ...hooks, updatedAt: "2026-11-13" }).jsonLd;

    expect(article).toEqual({
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: "Les hooks de React",
      description: "Gérer le state et le cycle de vie.",
      url: "https://memento-dev.fr/docs/react/hooks",
      inLanguage: "fr",
      image: "https://memento-dev.fr/opengraph/default.png",
      dateModified: "2026-11-13",
      isPartOf: { "@type": "WebSite", name: "Memento Dev", url: "https://memento-dev.fr/" },
    });
  });

  test("describes the breadcrumb for search results", () => {
    const [, breadcrumb] = buildPageMetadata(site, hooks).jsonLd;

    expect(breadcrumb).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: "https://memento-dev.fr/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "React",
          item: "https://memento-dev.fr/docs/react",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Hooks",
          item: "https://memento-dev.fr/docs/react/hooks",
        },
      ],
    });
  });
});

describe("serializeJsonLd", () => {
  test("cannot close the script element it is written in", () => {
    const json = serializeJsonLd({ headline: "</script><script>alert(1)</script>" });

    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)).toEqual({ headline: "</script><script>alert(1)</script>" });
  });
});
