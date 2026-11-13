import { expect, test } from "@playwright/test";

const SITE = "https://memento-dev.fr";

test.describe("document metadata", () => {
  test("declares the canonical URL of the page", async ({ page }) => {
    await page.goto("/e2e/sommaire");

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE}/e2e/sommaire`,
    );
  });

  test("describes the page for social networks", async ({ page }) => {
    await page.goto("/e2e/sommaire");
    const property = (name: string) => page.locator(`meta[property="${name}"]`);

    await expect(property("og:title")).toHaveAttribute(
      "content",
      "Sommaire et navigation · Memento Dev",
    );
    await expect(property("og:type")).toHaveAttribute("content", "article");
    await expect(property("og:image")).toHaveAttribute("content", `${SITE}/opengraph/default.png`);
    await expect(property("article:modified_time")).toHaveAttribute("content", "2026-11-13");
  });

  test("describes the article and its breadcrumb as structured data", async ({ page }) => {
    await page.goto("/e2e/sommaire");

    const structuredData = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((script) => JSON.parse(script.textContent ?? "")));

    expect(structuredData.map((data) => data["@type"])).toEqual(["TechArticle", "BreadcrumbList"]);
    expect(structuredData[1].itemListElement.map((item: { name: string }) => item.name)).toEqual([
      "Accueil",
      "Fixtures",
      "Sommaire",
    ]);
  });

  test("describes the home page as the website", async ({ page }) => {
    await page.goto("/");

    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts.map((script) => JSON.parse(script.textContent ?? "")["@type"]),
      );

    expect(types).toEqual(["WebSite"]);
  });
});

test.describe("crawler files", () => {
  test("sitemap.xml lists the documents with their update date", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    const xml = await response.text();

    expect(response.headers()["content-type"]).toContain("application/xml");
    expect(xml).toContain(`<loc>${SITE}/</loc>`);
    expect(xml).toContain(
      `<url><loc>${SITE}/e2e/sommaire</loc><lastmod>2026-11-13</lastmod></url>`,
    );
  });

  test("robots.txt points crawlers to the sitemap", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();

    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
