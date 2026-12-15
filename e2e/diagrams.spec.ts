import { expect, test } from "@playwright/test";

test.describe("Schémas", () => {
	test("un schéma Mermaid est nommé et accompagné de sa version texte", async ({ page }) => {
		await page.goto("/certifications/dwwm/at2/cp7");
		const diagram = page.locator("figure.diagram");
		await expect(diagram.getByRole("document", { name: "Schéma MVC pour une application web basique" })).toBeVisible();
		await diagram.getByText("Version texte du schéma").click();
		await expect(diagram.getByRole("listitem").filter({ hasText: "1. Client → Contrôleur" })).toBeVisible();
	});

	test("plusieurs schémas sur une page n'ont aucun identifiant en double", async ({ page }) => {
		await page.goto("/docs/merise/mld");
		await expect(page.locator("figure.diagram")).toHaveCount(6);
		const ids = await page.locator("[id]").evaluateAll((elements) => elements.map((element) => element.id));
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
	});

	test("le contenu d'un schéma est trouvable par la recherche", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: /Rechercher/ }).click();
		await page.getByRole("combobox", { name: /Rechercher/ }).fill("table_1_contains_table_2");
		await expect(page.getByRole("listbox", { name: "Résultats de recherche" }).getByRole("option", { name: /MLD/ })).toBeVisible();
	});
});
