/** Identity of the website, shared by every page. */
export interface Site {
  readonly name: string;
  /** Absolute origin, without trailing slash. */
  readonly url: string;
  /** BCP 47 language of the content. */
  readonly language: string;
  /** Open Graph locale. */
  readonly locale: string;
  /** Sharing image used when a page has none, as a path of the public folder. */
  readonly defaultImage: string;
}

export const MEMENTO_DEV: Site = {
  name: "Memento Dev",
  url: "https://memento-dev.fr",
  language: "fr",
  locale: "fr_FR",
  defaultImage: "/opengraph/default.png",
};
