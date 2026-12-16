import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function runScript(page: import("@playwright/test").Page, script: string) {
	await page.getByLabel("Ta requête").fill(script);
	await page.getByRole("button", { name: "Exécuter" }).click();
}

test.describe("sandbox SQL", () => {
	test("exécute une requête sur PostgreSQL et affiche le tableau", async ({ page }) => {
		await page.goto("/");
		await runScript(page, "SELECT name FROM branch ORDER BY id_branch");
		const table = page.getByRole("table", { name: "Résultat de la requête 1" });
		await expect(table.getByRole("cell", { name: "Agence Lyon Part-Dieu" })).toBeVisible();
		await expect(page.getByText("5 lignes")).toBeVisible();
		await expect(page.getByRole("status")).toHaveText("1 requête exécutée.");
	});

	test("passe sur MariaDB et garde le choix au rechargement", async ({ page }) => {
		await page.goto("/");
		await page.getByLabel("MariaDB").check();
		await runScript(page, "SELECT VERSION() LIKE '%MariaDB%' AS mariadb");
		await expect(page.getByRole("table").getByRole("cell", { name: "1", exact: true })).toBeVisible();
		await page.reload();
		await expect(page.getByLabel("MariaDB")).toBeChecked();
	});

	test("montre l'erreur et les requêtes non exécutées", async ({ page }) => {
		await page.goto("/");
		await runScript(page, "SELECT * FROM inexistante; SELECT 1");
		await expect(page.getByText(/inexistante.*does not exist/)).toBeVisible();
		await expect(page.getByText("Non exécutée : une requête précédente a échoué.")).toBeVisible();
		await expect(page.getByRole("status")).toHaveText("Exécution terminée avec une erreur.");
	});

	test("garde les modifications dans la session, puis réinitialise la base", async ({ page }) => {
		await page.goto("/");
		await runScript(page, "DELETE FROM customer_holds_account");
		await expect(page.getByText("DELETE · 36 lignes touchées")).toBeVisible();
		await runScript(page, "SELECT COUNT(*) AS n FROM customer_holds_account");
		await expect(page.getByRole("cell", { name: "0", exact: true })).toBeVisible();
		await page.getByRole("button", { name: "Réinitialiser la base" }).click();
		await expect(page.getByRole("status")).toHaveText("La base PostgreSQL est revenue à son état de départ.");
		await runScript(page, "SELECT COUNT(*) AS n FROM customer_holds_account");
		await expect(page.getByRole("cell", { name: "36", exact: true })).toBeVisible();
	});

	test("affiche le texte renvoyé par la base sans l'interpréter", async ({ page }) => {
		await page.goto("/");
		await runScript(page, "SELECT '<img src=x onerror=alert(1)>' AS html");
		await expect(page.getByRole("cell", { name: "<img src=x onerror=alert(1)>" })).toBeVisible();
		await expect(page.locator(".results img")).toHaveCount(0);
	});

	test("se pré-remplit depuis un lien « Essayer » de la documentation", async ({ page }) => {
		await page.goto(`/?dialect=mariadb&query=${encodeURIComponent("SELECT 42 AS answer")}`);
		await expect(page.getByLabel("MariaDB")).toBeChecked();
		await expect(page.getByLabel("Ta requête")).toHaveValue("SELECT 42 AS answer");
	});

	test("s'exécute au clavier avec Ctrl + Entrée", async ({ page }) => {
		await page.goto("/");
		await page.getByLabel("Ta requête").fill("SELECT 7 AS seven");
		await page.getByLabel("Ta requête").press("Control+Enter");
		await expect(page.getByRole("cell", { name: "7", exact: true })).toBeVisible();
	});

	for (const colorScheme of ["dark", "light"] as const) {
		test(`ne présente aucun défaut d'accessibilité détectable (thème ${colorScheme})`, async ({ page }) => {
			await page.emulateMedia({ colorScheme });
			await page.goto("/");
			await runScript(page, "SELECT id_customer, sponsor_id FROM customer LIMIT 3; SELECT * FROM nope");
			await expect(page.getByRole("status")).toHaveText("Exécution terminée avec une erreur.");
			const results = await new AxeBuilder({ page }).analyze();
			expect(results.violations).toEqual([]);
		});
	}
});
