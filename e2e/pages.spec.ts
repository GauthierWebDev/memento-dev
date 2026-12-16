import { expect, test } from "@playwright/test";

test.describe("Accueil", () => {
	test("affiche le titre, la signature et les blocs de la maquette", async ({ page }) => {
		await page.goto("/");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Synthèses et ressources pour développeurs");
		await expect(page.getByText("« Souviens-toi que tu développeras. »")).toBeVisible();
		for (const name of ["Séries à suivre", "Dernières documentations", "Certifications", "Open source", "Communauté", "Bientôt"]) {
			await expect(page.getByRole("heading", { level: 2, name, exact: true })).toHaveCount(1);
		}
	});

	test("met en avant quatre catégories, dans l'ordre, avec des compteurs calculés", async ({ page }) => {
		await page.goto("/");
		const cards = page.locator(".domain-card");
		await expect(cards.getByRole("heading")).toHaveText(["Front-end", "Back-end", "Base de données", "Certifications"]);
		const card = (name: string) => cards.filter({ has: page.getByRole("heading", { name, exact: true }) });
		await expect(card("Front-end")).toContainText("19 documentations");
		await expect(card("Base de données")).toContainText("5 documentations");
		await expect(card("Certifications")).toContainText("26 synthèses");
		await expect(card("Certifications")).toContainText("DWWM, CDA, CDUI");
	});

	test("allume au survol une lueur de la couleur du thème, qui suit le pointeur", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: "Refuser" }).click();
		const card = page.locator(".domain-card[data-category='base-de-donnees']");
		const glow = () => card.evaluate((element) => getComputedStyle(element).backgroundImage);
		expect(await glow()).toContain("rgba(0, 0, 0, 0)");
		await card.scrollIntoViewIfNeeded();
		const box = await card.boundingBox();
		await page.mouse.move((box?.x ?? 0) + 40, (box?.y ?? 0) + 30);
		// Position du pointeur dans la carte, à l'arrondi du sous-pixel près.
		await expect.poll(glow).toMatch(/at (39|40)(\.\d+)?px (29|30)(\.\d+)?px/);
		// Teinte du thème Base de données (#2dd4bf), mélangée à la transparence.
		await expect.poll(glow).toMatch(/color\(srgb 0\.17\d* 0\.83\d* 0\.74\d* \/ 0\.3\)/);
		await expect.poll(() => card.locator(".domain-count").evaluate((element) => getComputedStyle(element).color)).toContain("color(srgb");
	});

	test("présente les trois publics avec une icône chacun", async ({ page }) => {
		await page.goto("/");
		const audiences = page.getByRole("list", { name: "Pour qui ?" }).getByRole("listitem");
		await expect(audiences).toHaveText(["Apprenants", "Reconversion", "Titres professionnels"]);
		for (const audience of await audiences.all()) {
			await expect(audience.locator("svg[aria-hidden='true']")).toHaveCount(1);
		}
	});

	test("met en avant trois séries, avec logo, compteur et flèche", async ({ page }) => {
		await page.goto("/");
		const series = page.getByRole("region", { name: "Séries à suivre" });
		await expect(series.getByRole("link")).toHaveText(["Suivre la série React", "Commencer par HTML", "Découvrir Merise"]);
		await expect(series.getByRole("link", { name: "Commencer par HTML" })).toHaveAttribute("href", "/docs/html");
		const cards = series.getByRole("listitem");
		await expect(cards).toHaveCount(3);
		await expect(cards.first()).toContainText("8 documentations");
		for (const card of await cards.all()) {
			// Le logo de la techno et la flèche, tous deux décoratifs.
			await expect(card.locator("svg[aria-hidden='true']")).toHaveCount(2);
		}
	});

	test("fait monter le reflet des séries progressivement au survol", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: "Refuser" }).click();
		const card = page.getByRole("region", { name: "Séries à suivre" }).getByRole("listitem").first();
		expect(await card.evaluate((element) => getComputedStyle(element).transitionProperty)).toContain("--edge-glow");
		const edge = () => card.evaluate((element) => getComputedStyle(element).getPropertyValue("--edge-glow"));
		const resting = await edge();
		await card.hover();
		await expect.poll(edge).not.toBe(resting);
	});

	test("annonce le Back-end à venir, sans lien vers une page vide", async ({ page }) => {
		await page.goto("/");
		const backEnd = page.locator(".domain-card").filter({ has: page.getByRole("heading", { name: "Back-end", exact: true }) });
		await expect(backEnd).toContainText("À venir");
		await expect(backEnd).toContainText("Express.js, Node.js, PHP");
		await expect(backEnd.getByRole("link")).toHaveCount(0);
	});

	test("n'affiche le bloc Bientôt qu'une seule fois", async ({ page }) => {
		await page.goto("/");
		await expect(page.getByText("Express.js", { exact: true })).toHaveCount(1);
	});

	test("liste trois dernières documentations, étiquetées par techno, avec horloge et sans flèche", async ({ page }) => {
		await page.goto("/");
		const latest = page.getByRole("region", { name: "Dernières documentations" }).locator(".doc-item");
		await expect(latest).toHaveCount(3);
		const first = latest.first();
		// Temps de lecture et date de mise à jour sur deux lignes distinctes, chacune avec son icône.
		await expect(first.locator(".doc-item-meta li")).toHaveText([/^\d+ min de lecture$/, /^Mis à jour le \d+ \S+ \d{4}$/]);
		await expect(first.locator(".techno-tag")).toHaveText(/^(HTML|JavaScript|React|Merise)$/);
		// L'horloge et le calendrier, mais pas de flèche.
		await expect(first.locator("svg[aria-hidden='true']")).toHaveCount(2);
	});

	test("allume les dernières documentations d'une lueur de la couleur de leur techno", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("button", { name: "Refuser" }).click();
		const card = page.getByRole("region", { name: "Dernières documentations" }).locator(".doc-item").first();
		const tagColor = await card.locator(".techno-tag").evaluate((element) => getComputedStyle(element).backgroundColor);
		// La bordure prend au survol la couleur de l'étiquette (canaux 0-255 contre 0-1, au centième près).
		const tagChannels = (tagColor.match(/\d+/g) ?? []).slice(0, 3).map((channel) => Number(channel) / 255);
		await card.hover();
		await expect
			.poll(async () => {
				const border = await card.evaluate((element) => getComputedStyle(element).borderTopColor);
				const channels = (border.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
				return channels.every((channel, index) => Math.abs(channel - (tagChannels[index] ?? -1)) < 0.01);
			})
			.toBe(true);
		await expect.poll(() => card.evaluate((element) => getComputedStyle(element).backgroundImage)).toMatch(/radial-gradient\(.*color\(srgb/);
	});
});

test.describe("Dates de mise à jour", () => {
	test("les commits de masse n'écrasent pas les dates : elles restent variées", async ({ page }) => {
		await page.goto("/domaines/front-end");
		const dates = await page.locator(".doc-item-meta time").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime")));
		expect(new Set(dates).size).toBeGreaterThan(1);
	});
});

test.describe("Index de domaine", () => {
	test("une techno multi-domaines apparaît dans chacun de ses domaines", async ({ page }) => {
		for (const domain of ["base-de-donnees", "conception"]) {
			await page.goto(`/domaines/${domain}`);
			await expect(page.getByRole("heading", { level: 2, name: "Merise" })).toBeVisible();
			await expect(page.getByRole("link", { name: "Modèle Conceptuel de Données (MCD) Merise" })).toHaveAttribute("href", "/docs/merise/mcd");
		}
	});

	test("liste les technos à venir du domaine", async ({ page }) => {
		await page.goto("/domaines/conception");
		await expect(page.getByRole("region", { name: "Bientôt" })).toContainText("UML");
	});
});

test.describe("Pages hub et éditoriales", () => {
	test("la page docs liste les technos rédigées et à venir depuis les collections", async ({ page }) => {
		await page.goto("/docs");
		await expect(page.getByRole("link", { name: "React", exact: true }).last()).toBeVisible();
		await expect(page.locator(".prose")).toContainText("8 documentations");
		await expect(page.locator(".prose")).toContainText("Express.js");
	});

	test("la page certifications distingue publiées et en cours", async ({ page }) => {
		await page.goto("/certifications");
		await expect(page.locator(".prose").getByRole("link", { name: "DWWM" })).toHaveAttribute("href", "/certifications/dwwm");
		await expect(page.locator(".prose")).toContainText("CDUI : Concepteur Designer UI");
	});

	test("une CP mène à la suivante, même dans l'activité type suivante", async ({ page }) => {
		await page.goto("/certifications/dwwm/at1/cp4");
		await expect(page.getByRole("navigation", { name: "Navigation dans le titre DWWM" }).getByRole("link", { name: /Suivant/ })).toHaveAttribute("href", "/certifications/dwwm/at2");
	});

	test("la page influenceurs liste la communauté depuis les données", async ({ page }) => {
		await page.goto("/communaute/influenceurs");
		await expect(page.getByRole("link", { name: "Korben" })).toHaveAttribute("href", "https://korben.info/");
		await expect(page.getByRole("link", { name: "laConsole" })).toBeVisible();
	});

	test("une documentation en brouillon n'est pas publiée", async ({ page }) => {
		const response = await page.goto("/docs/javascript/evenements");
		expect(response?.status()).toBe(404);
		await page.goto("/docs/javascript");
		await expect(page.getByRole("navigation", { name: "Sommaire de la série JavaScript" }).getByRole("listitem")).toHaveCount(6);
	});

	test("la page 404 est servie pour une URL inconnue", async ({ page }) => {
		const response = await page.goto("/docs/inexistante");
		expect(response?.status()).toBe(404);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page introuvable");
	});
});
