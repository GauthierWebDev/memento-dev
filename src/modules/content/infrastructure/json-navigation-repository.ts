import * as v from "valibot";
import type { NavigationRepository } from "../application/navigation-repository";
import type { Navigation, NavigationItem } from "../domain/navigation";

interface RawNavigationItem {
  label: string;
  href: string;
  children?: RawNavigationItem[] | undefined;
}

const NavigationItemSchema: v.GenericSchema<RawNavigationItem> = v.object({
  label: v.pipe(v.string(), v.nonEmpty()),
  href: v.pipe(v.string(), v.startsWith("/", "must be a site path starting with /")),
  children: v.optional(v.array(v.lazy(() => NavigationItemSchema))),
});

const NavigationSchema = v.array(
  v.object({
    label: v.pipe(v.string(), v.nonEmpty()),
    items: v.array(NavigationItemSchema),
  }),
);

function toNavigationItem(item: RawNavigationItem): NavigationItem {
  return {
    label: item.label,
    href: item.href,
    children: (item.children ?? []).map(toNavigationItem),
  };
}

/** Navigation written as JSON by the authors (content/navigation.json). */
export class JsonNavigationRepository implements NavigationRepository {
  private readonly navigation: Navigation;

  /** Several sources are concatenated, in order (e.g. the site and the test fixtures). */
  constructor(sourceName: string, ...sources: unknown[]) {
    this.navigation = sources.flatMap((source) => {
      const result = v.safeParse(NavigationSchema, source);
      if (!result.success) {
        throw new Error(`Invalid navigation in ${sourceName}:\n${v.summarize(result.issues)}`);
      }
      return result.output.map((section) => ({
        label: section.label,
        items: section.items.map(toNavigationItem),
      }));
    });
  }

  async load(): Promise<Navigation> {
    return this.navigation;
  }
}
