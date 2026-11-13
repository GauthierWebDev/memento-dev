import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("search palette", () => {
  test("finds a section and opens it", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Rechercher" }).click();
    await page
      .getByRole("combobox", { name: "Rechercher dans la documentation" })
      .fill("deuxième section");

    const option = page.getByRole("option").filter({ hasText: "Sommaire et navigation" });
    await expect(option).toContainText("Deuxième section");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/e2e\/sommaire#deuxieme-section$/);
  });

  test("opens with the keyboard shortcut, before any other interaction", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("ControlOrMeta+k");

    await expect(
      page.getByRole("dialog", { name: "Rechercher dans la documentation" }),
    ).toBeVisible();
    await expect(page.getByRole("combobox")).toBeFocused();
  });

  test("closes with Escape and gives the focus back to its button", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Rechercher" });
    await button.click();

    await page.keyboard.press("Escape");

    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("has no axe violation once open with results", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Rechercher" }).click();
    await page.getByRole("combobox").fill("section");
    await expect(page.getByRole("option").first()).toBeVisible();

    const results = await new AxeBuilder({ page })
      .include(".md-search-dialog")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("is not offered, as it could not work", async ({ page }) => {
      await page.goto("/");

      await expect(page.getByRole("button", { name: "Rechercher" })).toBeHidden();
    });
  });
});
