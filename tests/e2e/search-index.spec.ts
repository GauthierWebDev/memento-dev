import { expect, test } from "@playwright/test";

test("the search index lists the sections of every document, code aside", async ({ request }) => {
  const response = await request.get("/search-index.json");
  const index: {
    url: string;
    title: string;
    sections: { id: string; heading?: string; text: string }[];
  }[] = await response.json();

  expect(response.headers()["cache-control"]).toBe("no-cache");
  expect(response.headers().etag).toBeTruthy();
  expect(response.headers()["content-encoding"]).toBe("gzip");

  const summary = index.find((document) => document.url === "/e2e/sommaire");
  expect(summary?.title).toBe("Sommaire et navigation");
  expect(summary?.sections.map((section) => section.heading)).toContain("Deuxième section");

  const components = index.find((document) => document.url === "/e2e/composants");
  expect(JSON.stringify(components)).not.toContain("document.body");
});
