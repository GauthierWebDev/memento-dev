import { expect, test } from "@playwright/test";

const sidebarOf = (page: import("@playwright/test").Page) =>
  page.getByRole("navigation", { name: "Navigation principale" });

test("the sidebar keeps its scroll position from page to page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/e2e/sommaire");
  const link = sidebarOf(page).getByRole("link", { name: "Composants" });
  await link.scrollIntoViewIfNeeded();
  const scrollBeforeLeaving = await sidebarOf(page).evaluate((sidebar) => sidebar.scrollTop);
  expect(scrollBeforeLeaving).toBeGreaterThan(0);

  await link.click();
  await expect(page).toHaveURL(/\/e2e\/composants$/);

  expect(await sidebarOf(page).evaluate((sidebar) => sidebar.scrollTop)).toBe(scrollBeforeLeaving);
});

test("pages cross-fade through a cross-document view transition", async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener("pagereveal", (event) => {
      const transition = (event as Event & { viewTransition?: unknown }).viewTransition;
      Object.assign(window, { revealedWithTransition: Boolean(transition) });
    });
  });
  await page.goto("/e2e/sommaire");

  await sidebarOf(page).getByRole("link", { name: "Composants" }).click();
  await expect(page).toHaveURL(/\/e2e\/composants$/);

  expect(
    await page.evaluate(
      () => (window as unknown as { revealedWithTransition: boolean }).revealedWithTransition,
    ),
  ).toBe(true);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("pages change without transition", async ({ page }) => {
    await page.addInitScript(() => {
      window.addEventListener("pagereveal", (event) => {
        const transition = (event as Event & { viewTransition?: unknown }).viewTransition;
        Object.assign(window, { revealedWithTransition: Boolean(transition) });
      });
    });
    await page.goto("/e2e/sommaire");

    await sidebarOf(page).getByRole("link", { name: "Composants" }).click();
    await expect(page).toHaveURL(/\/e2e\/composants$/);

    expect(
      await page.evaluate(
        () => (window as unknown as { revealedWithTransition: boolean }).revealedWithTransition,
      ),
    ).toBe(false);
  });
});

test("a page is prefetched while the pointer rests on its link", async ({ page }) => {
  await page.goto("/e2e/sommaire");
  const prefetch = page.waitForRequest(
    (request) =>
      request.url().endsWith("/e2e/composants") &&
      /prefetch/.test(request.headers()["sec-purpose"] ?? ""),
  );

  await sidebarOf(page).getByRole("link", { name: "Composants" }).hover();

  expect((await prefetch).url()).toMatch(/\/e2e\/composants$/);
});
