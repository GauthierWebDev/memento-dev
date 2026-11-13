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

test("the development server swaps pages without reloading the document", async ({ page }) => {
  const errors: string[] = [];
  let documents = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    if (request.resourceType() === "document") documents++;
  });

  await page.goto("/docs/react/hooks");
  // Unbundled in development, the client entry takes a moment to start: a click before that is a full load.
  await expect(page.locator('md-island[data-island="search"][data-scheduled]')).toBeAttached();
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Le hook useReducer" })
    .click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "L'utilisation des reducers avec React",
  );
  await expect(page.locator("main")).toHaveCount(1);
  expect(documents).toBe(1);
  expect(errors).toEqual([]);
});
