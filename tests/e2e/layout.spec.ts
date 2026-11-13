import { expect, test } from "@playwright/test";

test.describe("skip link (RGAA 12.7)", () => {
  test("is the first focusable element and leads to the main content", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Aller au contenu" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });
});

test.describe("theme toggle", () => {
  test("switches the theme and remembers it across pages", async ({ page, colorScheme }) => {
    const otherTheme = colorScheme === "light" ? "dark" : "light";
    await page.goto("/");

    await page.getByRole("button", { name: "Thème sombre" }).click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", otherTheme);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", otherTheme);
  });

  test("reflects the active theme once mounted", async ({ page, colorScheme }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Thème sombre" });

    await toggle.hover();

    await expect(toggle).toHaveAttribute(
      "aria-pressed",
      colorScheme === "light" ? "false" : "true",
    );
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("is not offered, as it could not work", async ({ page }) => {
      await page.goto("/");

      await expect(page.getByRole("button", { name: "Thème sombre" })).toBeHidden();
    });
  });
});
