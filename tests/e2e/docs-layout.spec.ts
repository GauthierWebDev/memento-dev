import { expect, test } from "@playwright/test";

const PAGE = "/e2e/sommaire";

test.describe("documentation layout", () => {
  test("marks the current page in the main navigation", async ({ page }) => {
    await page.goto(PAGE);
    const navigation = page.getByRole("navigation", { name: "Navigation principale" });

    await expect(navigation.getByRole("link", { name: "Sommaire" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("situates the page with a breadcrumb", async ({ page }) => {
    await page.goto(PAGE);
    const breadcrumb = page.getByRole("navigation", { name: "Fil d'Ariane" });

    await expect(breadcrumb.getByRole("listitem")).toHaveText(["Accueil", "Fixtures", "Sommaire"]);
  });

  test("lists the sections of the page, without emoji", async ({ page }) => {
    await page.goto(PAGE);
    const toc = page.getByRole("navigation", { name: "Sur cette page" });

    await expect(toc.getByRole("link")).toHaveText([
      "Première section",
      "Une sous-section",
      "Deuxième section",
    ]);
  });

  test("marks the section being read once the reader scrolls", async ({ page }) => {
    await page.goto(PAGE);

    await page.locator("#deuxieme-section").scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 2_000);

    await expect(
      page
        .getByRole("navigation", { name: "Sur cette page" })
        .getByRole("link", { name: "Deuxième section" }),
    ).toHaveAttribute("aria-current", "true");
  });

  test("links to the previous page of the reading order", async ({ page }) => {
    await page.goto(PAGE);

    await page.getByRole("link", { name: "Page précédente : Composants" }).click();

    await expect(page).toHaveURL(/\/e2e\/composants$/);
  });
});

test.describe("navigation drawer on narrow screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens from the menu button and closes with Escape", async ({ page }) => {
    await page.goto(PAGE);
    const navigation = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(navigation).toBeHidden();

    await page.getByRole("button", { name: "Menu" }).click();
    await expect(navigation).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("still opens and closes", async ({ page }) => {
      await page.goto(PAGE);
      const navigation = page.getByRole("navigation", { name: "Navigation principale" });

      await page.getByRole("button", { name: "Menu" }).click();
      await expect(navigation).toBeVisible();

      await navigation.getByRole("button", { name: "Fermer le menu" }).click();
      await expect(navigation).toBeHidden();
    });
  });
});
