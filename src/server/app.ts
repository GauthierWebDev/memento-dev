import vike from "@vikejs/hono";
import { Hono } from "hono";
import { compress } from "hono/compress";
import { etag } from "hono/etag";
import { getSearchIndex } from "@/modules/search";
import { getRobotsTxt, getSitemapXml } from "@/modules/seo";

export function createApp(): Hono {
  const app = new Hono();

  // vike(app) must come first: it only answers the URLs that are not handled afterwards.
  vike(app);

  app.get("/sitemap.xml", compress(), async (context) =>
    context.body(await getSitemapXml(), 200, { "Content-Type": "application/xml; charset=utf-8" }),
  );
  app.get("/robots.txt", (context) =>
    context.text(getRobotsTxt(), 200, { "Content-Type": "text/plain; charset=utf-8" }),
  );

  // Fetched by the search palette on its first opening; revalidated through its ETag.
  app.get("/search-index.json", etag(), compress(), async (context) => {
    context.header("Cache-Control", "no-cache");
    return context.json(await getSearchIndex());
  });

  return app;
}
