import { expect, test } from "@playwright/test";
import { auditedRoutes } from "./audited-routes";

const INTERNAL_LINK = /<a\b[^>]*\bhref="(\/[^"#]*)/g;

test("every internal link of every page leads somewhere", async ({ request }) => {
  const pages = auditedRoutes.filter((route) => route !== "/page-inexistante");
  const links = new Set<string>();

  for (const page of pages) {
    const html = await (await request.get(page)).text();
    for (const [, href] of html.matchAll(INTERNAL_LINK)) if (href) links.add(href);
  }

  const broken: string[] = [];
  for (const link of links) {
    const response = await request.get(link);
    if (!response.ok()) broken.push(`${link} (${response.status()})`);
  }

  expect(broken).toEqual([]);
});
