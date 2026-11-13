import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { cspViolations: violations });
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(`${event.violatedDirective}: ${event.blockedURI}`);
    });
  });
});

const violationsOf = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);

test("pages are served with a content security policy", async ({ request }) => {
  const policy = (await request.get("/")).headers()["content-security-policy"];

  expect(policy).toContain("default-src 'self'");
  expect(policy).toMatch(/script-src 'self'( 'sha256-[^']+')+/);
  expect(policy).toContain("frame-ancestors 'none'");
});

test("the policy blocks nothing the site needs, islands included", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/e2e/composants");

  await page.getByRole("button", { name: "Thème sombre" }).click();
  await page.getByRole("button", { name: "Copier le code" }).first().click();
  await page.getByRole("tab", { name: "TodoList.tsx" }).click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("section");
  await expect(page.getByRole("option").first()).toBeVisible();

  expect(await violationsOf(page)).toEqual([]);
});
