import { expect, test } from "@playwright/test";

test.describe("Favoris", () => {
	test("une doc mise en favori apparaît dans la page des favoris et peut en être retirée", async ({ page }) => {
		await page.goto("/docs/react/hooks");
		const toggle = page.getByRole("button", { name: "Mettre en favori" });
		await expect(toggle).toHaveAttribute("aria-pressed", "false");
		await toggle.click();
		await expect(toggle).toHaveAttribute("aria-pressed", "true");

		await page.getByRole("link", { name: "Mes favoris" }).click();
		const list = page.getByRole("list", { name: "Mes favoris" });
		await expect(list.getByRole("link", { name: "Les hooks de React" })).toHaveAttribute("href", "/docs/react/hooks");

		await page.getByRole("button", { name: "Retirer « Les hooks de React » des favoris" }).click();
		await expect(page.getByRole("status")).toHaveText("« Les hooks de React » retiré des favoris.");
		await expect(page.getByText("Tu n'as pas encore de favori.", { exact: false })).toBeVisible();
		await expect(page.getByRole("heading", { level: 1, name: "Mes favoris" })).toBeFocused();
	});

	test("l'état du bouton est conservé après rechargement", async ({ page }) => {
		await page.goto("/certifications/dwwm/at1/cp1");
		await page.getByRole("button", { name: "Mettre en favori" }).click();
		await page.reload();
		await expect(page.getByRole("button", { name: "Mettre en favori" })).toHaveAttribute("aria-pressed", "true");
	});

	test("la page des favoris n'est pas indexée", async ({ page }) => {
		await page.goto("/favoris");
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
	});
});
