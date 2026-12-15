
import { expect, test } from "@playwright/test";

test.describe("Page de documentation", () => {
	test("affiche le fil d'Ariane par le domaine principal", async ({ page }) => {
		await page.goto("/docs/merise/mcd");
		const breadcrumb = page.getByRole("navigation", { name: "Fil d'Ariane" });
		await expect(breadcrumb.getByRole("link")).toHaveText(["Accueil", "Base de données", "Merise"]);
		await expect(breadcrumb.locator("[aria-current=page]")).toHaveText("Modèle Conceptuel de Données (MCD) Merise");
	});

	test("liste tous les domaines d'une doc multi-domaines", async ({ page }) => {
		await page.goto("/docs/merise/mcd");
		await expect(page.getByRole("link", { name: "Conception" }).first()).toHaveAttribute("href", "/domaines/conception");
	});

	test("propose la table des matières sans emoji", async ({ page }) => {
		await page.goto("/docs/react/hooks");
		const toc = page.getByRole("navigation", { name: "Sur cette page" });
		await expect(toc.getByRole("link", { name: "Qu'est-ce qu'un hook ?", exact: true })).toBeVisible();
	});

	test("relie les docs de la série", async ({ page }) => {
		await page.goto("/docs/react/initialisation");
		const series = page.getByRole("navigation", { name: "Navigation dans la série" });
		await expect(series.getByRole("link", { name: /Précédent/ })).toHaveAttribute("href", "/docs/react");
		await expect(series.getByRole("link", { name: /Suivant/ })).toHaveAttribute("href", "/docs/react/jsx");
	});

	test("l'introduction d'une techno affiche le sommaire de sa série", async ({ page }) => {
		await page.goto("/docs/react");
		const summary = page.getByRole("navigation", { name: "Sommaire de la série React" });
		await expect(summary.getByRole("listitem")).toHaveCount(8);
	});

	test("les onglets de code se pilotent au clavier", async ({ page }) => {
		await page.goto("/docs/react/hooks");
		const firstTablist = page.getByRole("tablist").first();
		const tabs = firstTablist.getByRole("tab");
		await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
		await tabs.first().focus();
		await page.keyboard.press("ArrowRight");
		await expect(tabs.nth(1)).toBeFocused();
		await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
	});

	test("propose de modifier la page sur GitHub", async ({ page }) => {
		await page.goto("/docs/react/hooks");
		await expect(page.getByRole("link", { name: "Modifier cette page sur GitHub" })).toHaveAttribute("href", /\/edit\/main\/content\/docs\/react\/hooks\.mdx$/);
	});

});

test.describe("Progression de lecture", () => {
	const progress = (page: import("@playwright/test").Page) =>
		page.locator(".reading-progress-bar").evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a);

	test("la barre se remplit au fil du défilement de l'article", async ({ page }) => {
		await page.goto("/docs/react/hooks");
		await expect(page.locator(".reading-progress")).toHaveAttribute("aria-hidden", "true");
		await expect.poll(() => progress(page)).toBeLessThan(0.05);
		await page.locator("article").evaluate((article: HTMLElement) => window.scrollTo(0, article.offsetTop + article.offsetHeight / 2 - window.innerHeight / 2));
		await expect.poll(() => progress(page)).toBeGreaterThan(0.3);
		await expect.poll(() => progress(page)).toBeLessThan(0.7);
		await page.locator("article").evaluate((article: HTMLElement) => window.scrollTo(0, article.offsetTop + article.offsetHeight));
		await expect.poll(() => progress(page)).toBe(1);
	});

	test("n'apparaît pas sur les pages qui ne sont pas des articles", async ({ page }) => {
		await page.goto("/");
		await expect(page.locator(".reading-progress")).toHaveCount(0);
	});
});
