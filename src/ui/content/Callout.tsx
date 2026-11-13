import { children, type JSX, Show } from "solid-js";
import { Icon } from "../icons/Icon";
import type { IconName } from "../icons/icon-paths";

export type CalloutType = "note" | "tip" | "warning" | "question" | "danger";

interface CalloutLevel {
  readonly label: string;
  readonly icon: IconName;
  /** Label of the disclosure folding the body, when it is folded. */
  readonly disclosure: string;
}

const LEVELS: Record<CalloutType, CalloutLevel> = {
  note: { label: "Note", icon: "info", disclosure: "Lire la suite" },
  tip: { label: "Astuce", icon: "tip", disclosure: "Lire la suite" },
  warning: { label: "Attention", icon: "warning", disclosure: "Lire la suite" },
  question: { label: "Question", icon: "question", disclosure: "Voir la réponse" },
  danger: { label: "Danger", icon: "danger", disclosure: "Lire la suite" },
};

interface CalloutProps {
  readonly type?: CalloutType;
  /** Short title (for a question: the question); the level word stays available to assistive technologies. */
  readonly title?: JSX.Element;
  /**
   * Folds the body in a native disclosure that works without JavaScript. By
   * default a question folds its body, which holds the answer (readers try
   * first); `collapsible={false}` keeps the choices of a quiz visible.
   */
  readonly collapsible?: boolean;
  readonly children?: JSX.Element;
}

/** Interrupts the reading for an information not to be missed (design system Callout). */
export function Callout(props: CalloutProps) {
  const type = () => props.type ?? "note";
  const level = () => LEVELS[type()];
  // A question folds its answer by default; a quiz question (collapsible={false}) shows its choices.
  const isFolded = () => props.collapsible ?? type() === "question";
  // Resolved once: reading props.title twice would render it twice and break hydration.
  const title = children(() => props.title);

  return (
    <div class={`md-callout md-callout--${type()}`} role="note">
      <Icon name={level().icon} class="md-callout__icon" />
      <p class="md-callout__title">
        <Show when={title()} fallback={level().label}>
          <span class="sr-only">{level().label} : </span>
          {title()}
        </Show>
      </p>
      <Show when={isFolded()} fallback={<div class="md-callout__body">{props.children}</div>}>
        <details class="md-callout__body">
          <summary>{level().disclosure}</summary>
          {props.children}
        </details>
      </Show>
    </div>
  );
}
