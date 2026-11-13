import { toUiLabel } from "./ui-label";

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

const HOME_LABEL = "Accueil";

/**
 * Situates a page in the URL hierarchy, from the home page to the page itself.
 * `labelOf` names a URL path, or returns undefined when no page lives there.
 */
export function buildBreadcrumb(
  urlPath: string,
  labelOf: (urlPath: string) => string | undefined,
): Crumb[] {
  const segments = urlPath.split("/").filter(Boolean);
  if (segments.length === 0) return [];

  const ancestors = segments.flatMap((_segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label = labelOf(href);
    return label === undefined ? [] : [{ label: toUiLabel(label), href }];
  });

  return [{ label: HOME_LABEL, href: "/" }, ...ancestors];
}
