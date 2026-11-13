import { createHash } from "node:crypto";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { describe, expect, test } from "vitest";
import {
  buildContentSecurityPolicy,
  createContentSecurityPolicy,
  inlineScriptHashes,
} from "./content-security-policy";

const sha256 = (script: string) =>
  `'sha256-${createHash("sha256").update(script).digest("base64")}'`;

describe("inlineScriptHashes", () => {
  test("hashes every inline script, as the browser does", () => {
    const html = `<head><script>console.log(1)</script></head><body><script >var a = "<b>";</script></body>`;

    expect(inlineScriptHashes(html)).toEqual([sha256("console.log(1)"), sha256('var a = "<b>";')]);
  });

  test("hashes inline speculation rules, which browsers check against script-src", () => {
    const rules = '{"prefetch":[{"where":{"href_matches":"/*"}}]}';

    expect(inlineScriptHashes(`<script type="speculationrules">${rules}</script>`)).toEqual([
      sha256(rules),
    ]);
  });

  test("skips external scripts and data blocks such as JSON-LD", () => {
    const html = `<script src="/assets/app.js" type="module" async></script><script type="application/ld+json">{"@type":"WebSite"}</script>`;

    expect(inlineScriptHashes(html)).toEqual([]);
  });
});

describe("buildContentSecurityPolicy", () => {
  test("allows the site, the hashed inline scripts and the analytics origin only", () => {
    const policy = buildContentSecurityPolicy({
      scriptHashes: ["'sha256-abc'"],
      analyticsOrigin: "https://cloud.umami.is",
    });

    expect(policy.split("; ")).toEqual([
      "default-src 'self'",
      "script-src 'self' 'sha256-abc' https://cloud.umami.is",
      "connect-src 'self' https://cloud.umami.is",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]);
  });

  test("omits the analytics origin when analytics are disabled", () => {
    const policy = buildContentSecurityPolicy({ scriptHashes: [], analyticsOrigin: undefined });

    expect(policy).toContain("script-src 'self';");
    expect(policy).toContain("connect-src 'self';");
  });
});

describe("contentSecurityPolicy middleware", () => {
  const middleware = createContentSecurityPolicy({ analyticsOrigin: undefined });

  test("protects HTML pages, allowing their own inline scripts", async () => {
    const response = await middleware(
      new Request("http://site/"),
      () =>
        new Response("<script>boot()</script>", {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    );

    expect(response.headers.get("Content-Security-Policy")).toContain(
      `script-src 'self' ${sha256("boot()")}`,
    );
    expect(await response.text()).toBe("<script>boot()</script>");
  });

  test.each([
    ["br", brotliCompressSync],
    ["gzip", gzipSync],
  ])(
    "hashes the scripts of a %s-compressed page and keeps its compressed body",
    async (encoding, compress) => {
      const body = compress(Buffer.from("<script>boot()</script>"));

      const response = await middleware(
        new Request("http://site/"),
        () =>
          new Response(body, {
            headers: { "Content-Type": "text/html", "Content-Encoding": encoding },
          }),
      );

      expect(response.headers.get("Content-Security-Policy")).toContain(sha256("boot()"));
      expect(response.headers.get("Content-Encoding")).toBe(encoding);
      expect(Buffer.from(await response.arrayBuffer())).toEqual(body);
    },
  );

  test("leaves other responses untouched", async () => {
    const response = await middleware(
      new Request("http://site/search-index.json"),
      () => new Response("[]", { headers: { "Content-Type": "application/json" } }),
    );

    expect(response.headers.has("Content-Security-Policy")).toBe(false);
  });
});
