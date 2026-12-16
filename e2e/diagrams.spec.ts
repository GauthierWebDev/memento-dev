import { expect, test } from "@playwright/test";

test.describe("Schémas", () => {
	test("un schéma Mermaid est nommé et accompagné de sa version texte", async ({ page }) => {
		await page.goto("/certifications/dwwm/at2/cp7");
		const diagram = page.locator("figure.diagram");
		await expect(diagram.getByRole("document", { name: "Schéma MVC pour une application web basique" })).toBeVisible();
		await diagram.getByText("Version texte du schéma").click();
		await expect(diagram.getByRole("listitem").filter({ hasText: "1. Client → Contrôleur" })).toBeVisible();
	});

	test("un schéma ModelIt affiche la version du thème courant", async ({ page }) => {
		await page.goto("/docs/merise/mld");
		const figure = page.locator("figure.model-diagram").first();
		const darkLink = figure.getByRole("link", { name: "MCD final de la banque" }).and(figure.locator(".model-diagram-dark"));
		const lightLink = figure.locator("a.model-diagram-light");
		await expect(darkLink).toBeVisible();
		await expect(darkLink).toHaveAttribute("href", "/images/merise/mcd-final-dark.svg");
		await expect(lightLink).toBeHidden();
		await page.getByRole("button", { name: "Thème clair" }).click();
		await expect(lightLink).toBeVisible();
		await expect(darkLink).toBeHidden();
	});

	test("un schéma ModelIt s'agrandit dans une fenêtre du site, sans quitter la page", async ({ page }) => {
		await page.goto("/docs/merise/mpd");
		const trigger = page.getByRole("link", { name: "MPD final de la banque pour PostgreSQL" }).and(page.locator(".model-diagram-dark"));
		await trigger.click();
		const viewer = page.getByRole("dialog", { name: "MPD final de la banque pour PostgreSQL" });
		await expect(viewer).toBeVisible();
		await expect(page).toHaveURL(/\/docs\/merise\/mpd$/);
		await expect(viewer.getByRole("img", { name: "MPD final de la banque pour PostgreSQL" })).toHaveAttribute("src", "/images/merise/mpd-final-dark.svg");
		await expect(viewer.getByRole("button", { name: "Fermer" })).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(viewer).toBeHidden();
		await expect(trigger).toBeFocused();

		await trigger.click();
		await viewer.getByRole("button", { name: "Fermer" }).click();
		await expect(viewer).toBeHidden();
	});

	test("le MLD textuel de la banque est trouvable par la recherche", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: /Rechercher/ }).click();
		await page.getByRole("combobox", { name: /Rechercher/ }).fill("customer_holds_account");
		await expect(page.getByRole("listbox", { name: "Résultats de recherche" }).getByRole("option", { name: /MLD/ })).toBeVisible();
	});
});
