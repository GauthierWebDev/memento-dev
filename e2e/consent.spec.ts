import { expect, test, type Page } from "@playwright/test";

const UMAMI_SCRIPT = "https://cloud.umami.is/script.js";

// Le script Umami n'est jamais réellement téléchargé : on compte seulement les requêtes.
async function trackUmamiRequests(page: Page) {
	const requests: string[] = [];
	await page.route(UMAMI_SCRIPT, (route) => {
		requests.push(route.request().url());
		return route.fulfill({ contentType: "text/javascript", body: "" });
	});
	return requests;
}

const banner = (page: Page) => page.getByRole("region", { name: "Statistiques de visite" });

test.describe("Consentement aux statistiques", () => {
	test("demande le choix sans charger Umami tant qu'il n'est pas donné", async ({ page }) => {
		const requests = await trackUmamiRequests(page);
		await page.goto("/");
		await expect(banner(page)).toBeVisible();
		await expect(banner(page).getByRole("button", { name: "Accepter" })).toBeVisible();
		await expect(banner(page).getByRole("button", { name: "Refuser" })).toBeVisible();
		expect(requests).toHaveLength(0);
	});

	test("accepter charge Umami tout de suite et aux visites suivantes", async ({ page, context }) => {
		const requests = await trackUmamiRequests(page);
		await page.goto("/");
		await banner(page).getByRole("button", { name: "Accepter" }).click();
		await expect(banner(page)).toBeHidden();
		await expect.poll(() => requests.length).toBe(1);
		const cookie = (await context.cookies()).find((candidate) => candidate.name === "memento-statistiques");
		expect(cookie?.value).toBe("accepted");

		await page.goto("/docs/react");
		await expect(banner(page)).toBeHidden();
		await expect.poll(() => requests.length).toBe(2);
		await expect(page.locator('script[src="https://cloud.umami.is/script.js"]')).toHaveAttribute("data-website-id", /.+/);
	});

	test("refuser masque le bandeau sans jamais charger Umami", async ({ page }) => {
		const requests = await trackUmamiRequests(page);
		await page.goto("/");
		await banner(page).getByRole("button", { name: "Refuser" }).click();
		await expect(banner(page)).toBeHidden();
		await page.goto("/docs/react");
		await expect(banner(page)).toBeHidden();
		expect(requests).toHaveLength(0);
	});

	test("le choix peut être modifié depuis le pied de page", async ({ page }) => {
		const requests = await trackUmamiRequests(page);
		await page.goto("/");
		await banner(page).getByRole("button", { name: "Refuser" }).click();
		await page.getByRole("button", { name: "Gérer les statistiques" }).click();
		await expect(banner(page)).toBeVisible();
		await expect(banner(page).getByRole("button", { name: "Accepter" })).toBeFocused();
		await banner(page).getByRole("button", { name: "Accepter" }).click();
		await expect.poll(() => requests.length).toBe(1);
	});
});
