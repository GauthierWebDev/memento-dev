import { children, For, type JSX, Show } from "solid-js";

export type ResourceCategory = "language" | "tech" | "tool" | "cert" | "concept";

const MONOGRAM_LENGTH = 2;

interface ResourceCardProps {
  readonly href: string;
  readonly title: string;
  /** Two or three letters standing for the resource; the first letters of the title by default. */
  readonly monogram?: string;
  /** Category coloring the monogram; the accent color otherwise. */
  readonly category?: ResourceCategory;
  /** One-line description, 80 characters at most. */
  readonly children?: JSX.Element;
}

/** Entry card towards a resource (design system ResourceCard). */
export function ResourceCard(props: ResourceCardProps) {
  const monogram = () => props.monogram ?? props.title.slice(0, MONOGRAM_LENGTH);
  // Resolved once: reading props.children twice would render it twice and break hydration.
  const description = children(() => props.children);

  return (
    <a href={props.href} class={props.category ? `md-card md-card--${props.category}` : "md-card"}>
      <span class="md-card__head">
        <span class="md-card__mono" aria-hidden="true">
          {monogram()}
        </span>
        <span class="md-card__title">{props.title}</span>
      </span>
      <Show when={description()}>
        {/* A block: MDX wraps multi-line descriptions in paragraphs. */}
        <div class="md-card__desc">{description()}</div>
      </Show>
    </a>
  );
}

/** Grid of resource cards, as a list: every card gets its own list item. */
export function ResourceGrid(props: { readonly children?: JSX.Element }) {
  const cards = children(() => props.children);
  const items = () =>
    cards.toArray().filter((card) => !(typeof card === "string" && card.trim() === ""));

  return (
    <ul class="md-grid">
      <For each={items()}>{(card) => <li>{card}</li>}</For>
    </ul>
  );
}
