import { createUniqueId, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Icon } from "../icons/Icon";

interface RememberProps {
  /** Heading level matching the place of the box in the page. */
  readonly level?: 2 | 3;
  /** « À retenir » or a short variant of the same meaning. */
  readonly title?: string;
  /** The 3 to 5 points to keep in mind, as a Markdown list. */
  readonly children?: JSX.Element;
}

/** The « À retenir » box closing a document: the memento of the page. */
export function Remember(props: RememberProps) {
  const headingId = createUniqueId();

  return (
    <section class="md-remember" aria-labelledby={headingId}>
      <div class="md-remember__head">
        <span class="md-remember__mark">
          <Icon name="hourglass" class="size-[18px]" />
        </span>
        <Dynamic component={`h${props.level ?? 2}`} id={headingId} class="md-remember__title">
          {props.title ?? "À retenir"}
        </Dynamic>
      </div>
      {props.children}
    </section>
  );
}
