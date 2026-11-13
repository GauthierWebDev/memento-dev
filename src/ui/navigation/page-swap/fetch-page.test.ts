import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchPage } from "./fetch-page";

const PAGE_URL = new URL("https://memento-dev.fr/docs/react");

function serve(body: string, init: ResponseInit & { url?: string }) {
  const response = new Response(body, init);
  Object.defineProperty(response, "url", { value: init.url ?? PAGE_URL.href });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => response),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPage", () => {
  test("returns the HTML of the page and its final URL", async () => {
    serve("<h1>React</h1>", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
      url: "https://memento-dev.fr/docs/react/",
    });

    await expect(fetchPage(PAGE_URL)).resolves.toEqual({
      url: new URL("https://memento-dev.fr/docs/react/"),
      html: "<h1>React</h1>",
    });
  });

  test("returns the error page of an unknown URL, to render it", async () => {
    serve("<h1>Page introuvable</h1>", { status: 404, headers: { "Content-Type": "text/html" } });

    await expect(fetchPage(PAGE_URL)).resolves.toMatchObject({ html: "<h1>Page introuvable</h1>" });
  });

  test("rejects a server error, left to a full load", async () => {
    serve("Erreur", { status: 500, headers: { "Content-Type": "text/html" } });

    await expect(fetchPage(PAGE_URL)).rejects.toThrow("500");
  });

  test("rejects what is not a page", async () => {
    serve("{}", { headers: { "Content-Type": "application/json" } });

    await expect(fetchPage(PAGE_URL)).rejects.toThrow("not a page");
  });
});
