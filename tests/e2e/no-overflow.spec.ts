import { expect, test } from "@playwright/test";
import { auditedRoutes } from "./audited-routes";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

/** Elements sticking out of the article column (scrollable areas excepted). */
function overflowingElements() {
  const article = document.querySelector("article");
  if (!article) return [];
  const limit = article.getBoundingClientRect().right + 1;

  return [...article.querySelectorAll<HTMLElement>("*")]
    .filter((element) => element.getBoundingClientRect().right > limit)
    .filter((element) => !element.closest("pre, [tabindex='0'], .md-tabs__list"))
    .map((element) => `${element.tagName.toLowerCase()}.${[...element.classList].join(".")}`)
    .slice(0, 5);
}

for (const viewport of VIEWPORTS) {
  test.describe(`on ${viewport.name}`, () => {
    test.use({ viewport });

    for (const route of auditedRoutes.filter((url) => url !== "/page-inexistante")) {
      test(`nothing overflows the article of ${route}`, async ({ page }) => {
        await page.goto(route);

        expect(await page.evaluate(overflowingElements)).toEqual([]);
      });
    }
  });
}
