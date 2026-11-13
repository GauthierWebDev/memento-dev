import { expect, test } from "@playwright/test";

const FIXTURE = "/e2e/composants";

test.describe("code block", () => {
  test("is captioned with its file name and language", async ({ page }) => {
    await page.goto(FIXTURE);
    const block = page.getByRole("figure").filter({ hasText: "Bonjour" });

    await expect(block.locator("figcaption")).toContainText("tsx");
  });

  test("copies its code and announces it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(FIXTURE);
    const block = page.getByRole("figure").filter({ hasText: "Bonjour" });

    await block.getByRole("button", { name: "Copier le code" }).click();

    await expect(block.getByRole("status")).toHaveText("Code copié");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'import { render } from "solid-js/web";\nconst App = () => <h1>Bonjour</h1>; // commentaire\n\nrender(() => <App />, document.body);',
    );
  });

  test("copies with a few hundred bytes of JavaScript, without the framework", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(FIXTURE);
    await page.waitForLoadState("networkidle");
    const lazyScriptBytes: number[] = [];
    page.on("response", async (response) => {
      if (response.request().resourceType() === "script") {
        lazyScriptBytes.push((await response.body()).length);
      }
    });

    await page.getByRole("button", { name: "Copier le code" }).first().click();
    await expect(page.getByRole("status").first()).toHaveText("Code copié");

    const total = () => lazyScriptBytes.reduce((sum, bytes) => sum + bytes, 0);
    await expect.poll(total).toBeGreaterThan(0);
    expect(total()).toBeLessThan(2_000);
  });
});
