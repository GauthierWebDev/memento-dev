import { expect, test } from "@playwright/test";
import { auditedRoutes } from "./audited-routes";

const SUBSET = /\/fonts\/subset\/[\w-]+\.[0-9a-f]{8}\.woff2$/;

for (const route of auditedRoutes) {
  // A character outside the subsets would make the page download a full Latin file (30 to 40 kB).
  test(`${route} downloads only font subsets`, async ({ page }) => {
    const fonts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "font") fonts.push(new URL(request.url()).pathname);
    });

    await page.goto(route);
    await page.waitForLoadState("networkidle");

    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.filter((font) => !SUBSET.test(font))).toEqual([]);
  });
}

test("preloads the subsets of the first paint, with a lasting cache", async ({ page, request }) => {
  await page.goto("/");
  const preloads = await page
    .locator('link[rel="preload"][as="font"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));

  expect(preloads).toHaveLength(2);
  for (const href of preloads) {
    expect(href).toMatch(SUBSET);
    const response = await request.get(href);
    expect(response.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
  }
});
