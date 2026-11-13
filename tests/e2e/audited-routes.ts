import { readdirSync } from "node:fs";
import { dirname, join, sep } from "node:path";

const CONTENT_ROOTS = ["content", join("tests", "e2e", "fixtures", "content")];

/** URL of every `<root>/<slug>/index.mdx` document. */
function documentUrls(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((path) => path.split(sep).at(-1) === "index.mdx")
    .map((path) => {
      const folder = dirname(path);
      return folder === "." ? "/" : `/${folder.split(sep).join("/")}`;
    });
}

/**
 * Routes audited for accessibility (RGAA) and HTML validity: every document of
 * the site and of the fixtures, plus the error page.
 */
export const auditedRoutes: readonly string[] = [
  ...CONTENT_ROOTS.flatMap(documentUrls).sort(),
  "/page-inexistante",
];
