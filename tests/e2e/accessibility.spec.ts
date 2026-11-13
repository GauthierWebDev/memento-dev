import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { auditedRoutes } from "./audited-routes";

/** RGAA 4.1 is aligned on WCAG 2.1 level AA. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const route of auditedRoutes) {
  test.describe(`accessibility of ${route}`, () => {
    test("has no axe violation", async ({ page }) => {
      await page.goto(route);

      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

      expect(results.violations).toEqual([]);
    });

    test("declares the page language (RGAA 8.3)", async ({ page }) => {
      await page.goto(route);

      await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    });

    test("has a non-empty title (RGAA 8.5)", async ({ page }) => {
      await page.goto(route);

      await expect(page).toHaveTitle(/\S/);
    });

    test("exposes a single main landmark (RGAA 12.6)", async ({ page }) => {
      await page.goto(route);

      await expect(page.getByRole("main")).toHaveCount(1);
    });

    test("has exactly one level-one heading (RGAA 9.1)", async ({ page }) => {
      await page.goto(route);

      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    });
  });
}
