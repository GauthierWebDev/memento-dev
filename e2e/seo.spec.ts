import { expect, test } from "@playwright/test";

test.describe("SEO", () => {
	test("une doc expose canonique, Open Graph et TechArticle multi-domaines", async ({ page }) => {
		await page.goto("/docs/merise/mcd");
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://memento-dev.fr/docs/merise/mcd");
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://memento-dev.fr/opengraph/merise.png");
		const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
		const article = jsonLd.map((text) => JSON.parse(text)).find((data) => data["@type"] === "TechArticle");
		expect(article.articleSection).toEqual(["Base de données", "Conception"]);
		const breadcrumb = jsonLd.map((text) => JSON.parse(text)).find((data) => data["@type"] === "BreadcrumbList");
		expect(breadcrumb.itemListElement.map((item: { name: string }) => item.name)).toEqual(["Accueil", "Base de données", "Merise", "Modèle Conceptuel de Données (MCD) Merise"]);
	});

	test("la 404 n'est ni canonique ni indexable", async ({ page }) => {
		await page.goto("/404");
		await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
	});

	test("le flux RSS liste les dernières documentations", async ({ request }) => {
		const response = await request.get("/rss.xml");
		expect(response.ok()).toBe(true);
		const feed = await response.text();
		expect(feed.match(/<item>/g)).toHaveLength(20);
		expect(feed).toContain("<link>https://memento-dev.fr/docs/");
	});

	test("robots.txt pointe vers le sitemap", async ({ request }) => {
		expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://memento-dev.fr/sitemap-index.xml");
	});
});
