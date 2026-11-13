import type { FetchedPage } from "./page-swap-router";

/** Status of the error page served for an unknown URL, which is rendered like any page. */
const NOT_FOUND = 404;

/** Fetches the HTML of a page of the site; rejects whatever is not a page to render. */
export async function fetchPage(url: URL): Promise<FetchedPage> {
  const response = await fetch(url, { headers: { Accept: "text/html" } });
  if (!(response.ok || response.status === NOT_FOUND)) {
    throw new Error(`The page answered ${response.status}.`);
  }
  if (!response.headers.get("Content-Type")?.startsWith("text/html")) {
    throw new Error(`${url.pathname} is not a page.`);
  }
  return { url: new URL(response.url), html: await response.text() };
}
