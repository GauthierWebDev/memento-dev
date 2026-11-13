import { expect, test } from "@playwright/test";

test("pages are revalidated and protected by security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["cache-control"]).toBe("no-cache");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
});

test("fingerprinted assets are cached for a year", async ({ page, request }) => {
  await page.goto("/");
  const stylesheet = await page.locator('link[rel="stylesheet"]').first().getAttribute("href");

  const headers = (await request.get(stylesheet ?? "")).headers();

  expect(headers["cache-control"]).toBe("public, max-age=31536000, immutable");
});
