import { expect, test } from "@playwright/test";

const FIXTURE = "/e2e/composants";

test("callout icons are centered on the first line of their title", async ({ page }) => {
  await page.goto(FIXTURE);

  for (const callout of await page.locator(".md-callout").all()) {
    const icon = await callout.locator("svg").first().boundingBox();
    const firstLine = await callout.locator(".md-callout__title").evaluate((title) => {
      const range = document.createRange();
      range.selectNodeContents(title);
      const lineHeight = Number.parseFloat(getComputedStyle(title).lineHeight);
      return {
        top: title.getBoundingClientRect().top,
        lineHeight,
        height: range.getBoundingClientRect().height,
      };
    });

    const iconCenter = (icon?.y ?? 0) + (icon?.height ?? 0) / 2;
    const lineCenter = firstLine.top + firstLine.lineHeight / 2;
    expect(Math.abs(iconCenter - lineCenter)).toBeLessThanOrEqual(1);
  }
});

test("resource grids are aligned with the text column", async ({ page }) => {
  await page.goto(FIXTURE);
  const paragraph = await page.locator(".md-prose > p").first().boundingBox();
  const firstCard = await page.locator(".md-grid .md-card").first().boundingBox();

  expect(firstCard?.x).toBeCloseTo(paragraph?.x ?? 0, 0);
});

test("a standalone resource card is spaced from what follows", async ({ page }) => {
  await page.goto(FIXTURE);
  const card = await page.locator(".md-prose > .md-card").boundingBox();
  const grid = await page.locator(".md-prose > .md-card + .md-grid").boundingBox();

  expect((grid?.y ?? 0) - ((card?.y ?? 0) + (card?.height ?? 0))).toBeGreaterThanOrEqual(16);
});

test("a code block inside a callout scrolls instead of overflowing it", async ({ page }) => {
  await page.goto(FIXTURE);
  const callout = page
    .locator(".md-callout")
    .filter({ hasText: "Un encadré qui contient du code" });

  const calloutBox = await callout.boundingBox();
  const codeBox = await callout.locator(".md-codeblock").boundingBox();

  expect((codeBox?.x ?? 0) + (codeBox?.width ?? 0)).toBeLessThanOrEqual(
    (calloutBox?.x ?? 0) + (calloutBox?.width ?? 0),
  );
});
