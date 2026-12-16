import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Toutes les pages du sitemap généré, plus la 404.
const sitemap = readFileSync("dist/sitemap-0.xml", "utf-8");
const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((match) => match[1] || "/");
paths.push("/404");

for (const theme of ["dark", "light"] as const) {
	test.describe(`Accessibilité en thème ${theme}`, () => {
		for (const path of paths) {
			test(`${path} ne présente aucune violation WCAG 2.2 AA`, async ({ page }) => {
				await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
				await page.goto(path);
				// Expressive Code rend focalisables les blocs de code qui défilent, après un court délai.
				await page.waitForFunction(() =>
					[...document.querySelectorAll<HTMLElement>(".expressive-code pre")].every((block) => block.scrollWidth <= block.clientWidth || block.hasAttribute("tabindex")),
				);
				const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
				expect(results.violations.map((violation) => `${violation.id} (${violation.nodes.length}) : ${violation.nodes[0]?.target.join(" ")}`)).toEqual([]);
			});
		}
	});
}
