import { describe, expect, test } from "vitest";
import type { Site } from "./site";
import { renderRobots, renderSitemap } from "./sitemap";

const site = { url: "https://memento-dev.fr" } as Site;

describe("renderSitemap", () => {
  test("lists every page with its absolute URL", () => {
    const xml = renderSitemap(site, [{ urlPath: "/" }, { urlPath: "/docs/react" }]);

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("<url><loc>https://memento-dev.fr/</loc></url>");
    expect(xml).toContain("<url><loc>https://memento-dev.fr/docs/react</loc></url>");
  });

  test("gives the last modification date when known", () => {
    const xml = renderSitemap(site, [{ urlPath: "/docs/react", updatedAt: "2026-11-13" }]);

    expect(xml).toContain(
      "<url><loc>https://memento-dev.fr/docs/react</loc><lastmod>2026-11-13</lastmod></url>",
    );
  });

  test("escapes the URLs", () => {
    expect(renderSitemap(site, [{ urlPath: "/a&b" }])).toContain(
      "<loc>https://memento-dev.fr/a&amp;b</loc>",
    );
  });
});

describe("renderRobots", () => {
  test("allows every crawler and points to the sitemap", () => {
    expect(renderRobots(site)).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://memento-dev.fr/sitemap.xml\n",
    );
  });
});
