import { expect, test } from "@playwright/test";

for (const route of ["/", "/docs/react/use-reducer", "/docs/merise/mcd"]) {
  test(`the development server renders ${route}`, async ({ page }) => {
    const response = await page.goto(route);

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("the development server answers 404 for an unknown page", async ({ request }) => {
  expect((await request.get("/page-inexistante")).status()).toBe(404);
});

test("the islands work in development, without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/docs/react/use-reducer");
  // Unbundled in development, the island loader takes a moment to start.
  await expect(page.locator('md-island[data-island="search"][data-scheduled]')).toBeAttached();

  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("reducer");

  await expect(page.getByRole("option").first()).toBeVisible();
  expect(errors).toEqual([]);
});
