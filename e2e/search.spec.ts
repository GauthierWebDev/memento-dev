import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Recherche", () => {
	test("s'ouvre avec Ctrl K et avec /", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Control+k");
		const dialog = page.getByRole("dialog", { name: "Rechercher dans le Memento" });
		await expect(dialog).toBeVisible();
		await expect(page.getByRole("combobox", { name: "Rechercher dans le Memento" })).toBeFocused();
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await page.keyboard.press("/");
		await expect(dialog).toBeVisible();
	});

	test("groupe les résultats par techno et surligne l'extrait", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: /Rechercher dans le Memento/ }).click();
		await page.getByRole("combobox", { name: "Rechercher dans le Memento" }).fill("useReducer");
		const results = page.getByRole("listbox", { name: "Résultats de recherche" });
		await expect(results.getByRole("group", { name: "React" })).toBeVisible();
		await expect(results.getByRole("option").first().locator("mark").first()).toBeVisible();
		await expect(page.getByRole("status")).toHaveText(/\d+ résultats?/);
	});

	test("se parcourt au clavier et ouvre le résultat choisi", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Control+k");
		const combobox = page.getByRole("combobox", { name: "Rechercher dans le Memento" });
		await combobox.fill("dictionnaire de données");
		await expect(page.getByRole("listbox", { name: "Résultats de recherche" }).getByRole("option").first()).toBeVisible();
		await page.keyboard.press("ArrowDown");
		const firstOption = page.getByRole("listbox", { name: "Résultats de recherche" }).getByRole("option").first();
		await expect(firstOption).toHaveAttribute("aria-selected", "true");
		await expect(combobox).toHaveAttribute("aria-activedescendant", (await firstOption.getAttribute("id")) ?? "");
		await page.keyboard.press("Enter");
		await expect(page).not.toHaveURL(/\.html/);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	});

	test("filtre par domaine, y compris pour une doc multi-domaines", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Control+k");
		await page.getByRole("dialog").getByLabel("Domaine").selectOption("Conception");
		await page.getByRole("combobox", { name: "Rechercher dans le Memento" }).fill("entité");
		const results = page.getByRole("listbox", { name: "Résultats de recherche" });
		await expect(results.getByRole("group", { name: "Merise" })).toBeVisible();
		await expect(results.getByRole("group")).toHaveCount(1);
	});

	test("la palette ouverte ne présente aucune violation axe", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Control+k");
		await page.getByRole("combobox", { name: "Rechercher dans le Memento" }).fill("hook");
		await expect(page.getByRole("listbox", { name: "Résultats de recherche" }).getByRole("option").first()).toBeVisible();
		const results = await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
		expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.target}`)).toEqual([]);
	});
});
