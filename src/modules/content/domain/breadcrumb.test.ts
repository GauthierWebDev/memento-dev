import { describe, expect, test } from "vitest";
import { buildBreadcrumb } from "./breadcrumb";

const titles = new Map([
  ["/", "Synthèses et ressources pour développeurs"],
  ["/docs", "Documentations du Memento"],
  ["/docs/react", "React"],
  ["/docs/react/hooks", "🎣 Les hooks de React"],
]);
const labelOf = (urlPath: string) => titles.get(urlPath);

describe("buildBreadcrumb", () => {
  test("goes from the home page to the current page", () => {
    expect(buildBreadcrumb("/docs/react/hooks", labelOf)).toEqual([
      { label: "Accueil", href: "/" },
      { label: "Documentations du Memento", href: "/docs" },
      { label: "React", href: "/docs/react" },
      { label: "Les hooks de React", href: "/docs/react/hooks" },
    ]);
  });

  test("skips the levels that are not pages", () => {
    const sparseLabels = (urlPath: string) => (urlPath === "/docs" ? undefined : labelOf(urlPath));

    expect(buildBreadcrumb("/docs/react", sparseLabels).map((crumb) => crumb.href)).toEqual([
      "/",
      "/docs/react",
    ]);
  });

  test("is empty on the home page", () => {
    expect(buildBreadcrumb("/", labelOf)).toEqual([]);
  });
});
