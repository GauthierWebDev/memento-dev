import { expect, test } from "@playwright/test";

test("declares the site icons, which are served", async ({ page, request }) => {
  await page.goto("/");

  const icons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));

  expect(icons).toEqual(["/favicon.ico", "/favicon.svg", "/apple-touch-icon.png"]);
  for (const icon of icons) expect((await request.get(icon)).ok()).toBe(true);
});

test("colors the browser interface after the active theme", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]'),
  ).toHaveAttribute("content", "#0b0d0c");
  await expect(
    page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]'),
  ).toHaveAttribute("content", "#f5f4ee");
});
