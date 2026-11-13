import { expect, test } from "@playwright/test";

test.describe("document page", () => {
  test("renders the MDX document under its frontmatter title", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Synthèses et ressources pour développeurs",
    );
    await expect(
      page.getByRole("heading", { level: 2, name: "Pourquoi cette plateforme ?" }),
    ).toBeVisible();
  });

  test("uses the frontmatter for the document title and description", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle("Synthèses et ressources pour développeurs · Memento Dev");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /^Plonge toi dans une documentation synthétique/,
    );
  });

  test("gives headings an anchor reachable from the URL", async ({ page }) => {
    await page.goto("/#pourquoi-cette-plateforme");

    await expect(page.locator("#pourquoi-cette-plateforme")).toHaveText(
      "Pourquoi cette plateforme ?",
    );
  });

  test("loads only the client entry upfront, the framework waiting for an interaction", async ({
    page,
  }) => {
    const scriptBytes: number[] = [];
    page.on("response", async (response) => {
      if (response.request().resourceType() === "script") {
        scriptBytes.push((await response.body()).length);
      }
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const upfrontBytes = scriptBytes.reduce((total, bytes) => total + bytes, 0);
    const upfrontScripts = scriptBytes.length;

    // Island loader and page-swap router: about 9.4 kB (4.4 kB gzip) today.
    expect(upfrontBytes).toBeLessThan(11_000);

    await page.getByRole("button", { name: "Thème sombre" }).hover();
    await expect.poll(() => scriptBytes.length).toBeGreaterThan(upfrontScripts);
  });
});

test.describe("unknown URL", () => {
  test("answers with a 404 status", async ({ request }) => {
    const response = await request.get("/page-inexistante");

    expect(response.status()).toBe(404);
  });

  test("explains that the page does not exist", async ({ page }) => {
    await page.goto("/page-inexistante");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page introuvable");
  });
});
