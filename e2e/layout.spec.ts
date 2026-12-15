
import { expect, test } from "@playwright/test";

test.describe("Layout", () => {
	test("le lien d'évitement est le premier élément focalisable et mène au contenu", async ({ page }) => {
		await page.goto("/");
		await page.keyboard.press("Tab");
		const skipLink = page.getByRole("link", { name: "Aller au contenu" });
		await expect(skipLink).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/#contenu$/);
	});

	test("le thème sombre est appliqué par défaut", async ({ page }) => {
		await page.goto("/");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	});

	test("le thème choisi est conservé après rechargement", async ({ page }) => {
		await page.goto("/");
		const toggle = page.getByRole("button", { name: "Thème clair" });
		await expect(toggle).toHaveAttribute("aria-pressed", "false");
		await toggle.click();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		await page.reload();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		await expect(page.getByRole("button", { name: "Thème clair" })).toHaveAttribute("aria-pressed", "true");
	});


	test("sur mobile, le bouton Menu ouvre la navigation", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/docs/react/hooks");
		const navigation = page.getByRole("navigation", { name: "Navigation principale" });
		await expect(navigation).toBeHidden();
		await page.getByRole("button", { name: "Menu" }).click();
		await expect(navigation).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(navigation).toBeHidden();
	});
});
