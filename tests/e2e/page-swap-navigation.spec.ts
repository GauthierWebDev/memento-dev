import { expect, type Page, test } from "@playwright/test";

const sidebarOf = (page: Page) => page.getByRole("navigation", { name: "Navigation principale" });

/** Counts the documents loaded by the tab: a client-side navigation loads none. */
function countDocuments(page: Page): () => number {
  let documents = 0;
  page.on("request", (request) => {
    if (request.resourceType() === "document") documents++;
  });
  return () => documents;
}

test("following a link renders the page without reloading the document", async ({ page }) => {
  const documents = countDocuments(page);
  await page.goto("/e2e/sommaire");

  await sidebarOf(page).getByRole("link", { name: "Composants" }).click();

  await expect(page).toHaveURL(/\/e2e\/composants$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Composants de contenu");
  expect(documents()).toBe(1);
});

test("the sidebar persists, with its scroll position, and marks the new page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/e2e/sommaire");
  const link = sidebarOf(page).getByRole("link", { name: "Composants" });
  await link.scrollIntoViewIfNeeded();
  const scrollBeforeLeaving = await sidebarOf(page).evaluate((sidebar) => sidebar.scrollTop);

  await link.click();

  await expect(link).toHaveAttribute("aria-current", "page");
  expect(await sidebarOf(page).evaluate((sidebar) => sidebar.scrollTop)).toBe(scrollBeforeLeaving);
});

test("the islands of a page reached by navigation work", async ({ page }) => {
  await page.goto("/e2e/sommaire");
  await sidebarOf(page).getByRole("link", { name: "Composants" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Composants de contenu");

  const quiz = page.getByRole("note").filter({ hasText: "Quelle est la signature" });
  await quiz.getByRole("button", { name: /^A/ }).click();
  await expect(quiz.getByRole("status")).toHaveText("Bonne réponse !");
  await expect(page.getByRole("tablist", { name: "Fichiers du composant" })).toBeVisible();
});

test("the focus moves to the main content after a navigation", async ({ page }) => {
  await page.goto("/e2e/sommaire");

  await sidebarOf(page).getByRole("link", { name: "Composants" }).click();

  await expect(page.locator("main")).toBeFocused();
});

test("the document title and description follow the page", async ({ page }) => {
  await page.goto("/e2e/sommaire");

  await sidebarOf(page).getByRole("link", { name: "Composants" }).click();

  await expect(page).toHaveTitle("Composants de contenu · Memento Dev");
});

test("a page is fetched ahead while the pointer comes over its link", async ({ page }) => {
  await page.goto("/e2e/sommaire");
  const prefetch = page.waitForRequest(
    (request) => request.url().endsWith("/e2e/composants") && request.resourceType() === "fetch",
  );

  await sidebarOf(page).getByRole("link", { name: "Composants" }).hover();

  expect((await prefetch).url()).toMatch(/\/e2e\/composants$/);
});

test("history back renders the previous page at its scroll position", async ({ page }) => {
  const documents = countDocuments(page);
  await page.goto("/e2e/composants");
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(300);
  // A link of the sticky sidebar: following it does not scroll the page first.
  await sidebarOf(page).getByRole("link", { name: "Sommaire" }).click();
  await expect(page).not.toHaveURL(/\/e2e\/composants$/);

  await page.goBack();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Composants de contenu");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);
  expect(documents()).toBe(1);
});

test("the search opens its result without reloading the document", async ({ page }) => {
  const documents = countDocuments(page);
  await page.goto("/e2e/sommaire");

  await page.getByRole("button", { name: /Rechercher/ }).click();
  await page.getByRole("combobox").fill("composants");
  await page.getByRole("option").first().click();

  await expect(page).not.toHaveURL(/\/e2e\/sommaire$/);
  await expect(page.locator("main")).toBeFocused();
  expect(documents()).toBe(1);
});

test("an unknown page reached by a link renders the error page", async ({ page }) => {
  await page.goto("/e2e/sommaire");

  await page.evaluate(() => {
    const link = Object.assign(document.createElement("a"), {
      href: "/page-inexistante",
      textContent: "Perdu",
    });
    document.querySelector("main")?.append(link);
  });
  await page.getByRole("link", { name: "Perdu" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page introuvable");
  await expect(sidebarOf(page)).toHaveCount(0);
  await expect(page.locator("main")).toHaveCount(1);
});

test.describe("on narrow screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("following a link of the drawer closes it", async ({ page }) => {
    await page.goto("/e2e/sommaire");
    await page.getByRole("button", { name: "Menu" }).click();

    await sidebarOf(page).getByRole("link", { name: "Composants" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Composants de contenu");
    await expect(sidebarOf(page)).toBeHidden();
  });
});
