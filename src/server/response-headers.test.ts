import { describe, expect, test } from "vitest";
import { cacheControlFor, responseHeaders } from "./response-headers";

describe("cacheControlFor", () => {
  test("keeps fingerprinted build assets for a year", () => {
    expect(cacheControlFor("/assets/static/app.p1IVaNmN.css", "text/css")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  test("revalidates HTML pages on every visit", () => {
    expect(cacheControlFor("/docs/react", "text/html; charset=utf-8")).toBe("no-cache");
  });

  test("keeps fonts for a month, their names not being fingerprinted", () => {
    expect(cacheControlFor("/fonts/instrument-sans-latin-wght-normal.woff2", "font/woff2")).toBe(
      "public, max-age=2592000",
    );
  });

  test("keeps font subsets for a year, their names being fingerprinted", () => {
    expect(
      cacheControlFor(
        "/fonts/subset/instrument-sans-latin-wght-normal.1a2b3c4d.woff2",
        "font/woff2",
      ),
    ).toBe("public, max-age=31536000, immutable");
  });

  test("keeps the other public files for a day", () => {
    expect(cacheControlFor("/opengraph/react.png", "image/png")).toBe("public, max-age=86400");
    expect(cacheControlFor("/sitemap.xml", "application/xml")).toBe("public, max-age=86400");
  });
});

describe("responseHeaders", () => {
  const html = () => new Response("<p>ok</p>", { headers: { "Content-Type": "text/html" } });

  test("adds the cache policy of the requested file", async () => {
    const response = await responseHeaders(new Request("http://site/docs/react"), html);

    expect(response.headers.get("Cache-Control")).toBe("no-cache");
  });

  test("keeps a cache policy set by the page, such as the one of the 404 page", async () => {
    const response = await responseHeaders(
      new Request("http://site/page-inexistante"),
      () => new Response("", { status: 404, headers: { "Cache-Control": "no-store, max-age=0" } }),
    );

    expect(response.headers.get("Cache-Control")).toBe("no-store, max-age=0");
  });

  test("protects every response with security headers", async () => {
    const response = await responseHeaders(new Request("http://site/"), html);

    expect(Object.fromEntries(response.headers)).toMatchObject({
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "x-frame-options": "DENY",
      "permissions-policy": "camera=(), microphone=(), geolocation=()",
      "strict-transport-security": "max-age=31536000",
    });
  });

  test("keeps the body and status of the response", async () => {
    const response = await responseHeaders(new Request("http://site/"), html);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("<p>ok</p>");
  });
});
