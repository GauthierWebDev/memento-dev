import { type JSX, Show } from "solid-js";
import { Icon } from "../icons/Icon";
import type { IconName } from "../icons/icon-paths";

export type CalloutType = "note" | "tip" | "warning" | "question" | "danger";

const LEVELS: Record<CalloutType, { readonly label: string; readonly icon: IconName }> = {
  note: { label: "Note", icon: "info" },
  tip: { label: "Astuce", icon: "tip" },
  warning: { label: "Attention", icon: "warning" },
  question: { label: "Question", icon: "question" },
  danger: { label: "Danger", icon: "danger" },
};

interface CalloutProps {
  readonly type?: CalloutType;
  /** Short title; the level word stays available to assistive technologies. */
  readonly title?: JSX.Element;
  /** Folded by default, through a native disclosure that works without JavaScript. */
  readonly collapsible?: boolean;
  readonly children?: JSX.Element;
}

/** Interrupts the reading for an information not to be missed (design system Callout). */
export function Callout(props: CalloutProps) {
  const level = () => LEVELS[props.type ?? "note"];
  const className = () => `md-callout md-callout--${props.type ?? "note"}`;

  const title = () => (
    <Show when={props.title} fallback={level().label}>
      <span class="sr-only">{level().label} : </span>
      {props.title}
    </Show>
  );
  const icon = () => <Icon name={level().icon} class="md-callout__icon" />;

  return (
    <Show
      when={props.collapsible}
      fallback={
        <div class={className()} role="note">
          {icon()}
          <p class="md-callout__title">{title()}</p>
          <div class="md-callout__body">{props.children}</div>
        </div>
      }
    >
      <details class={className()}>
        <summary class="md-callout__title">
          {icon()}
          {title()}
        </summary>
        <div class="md-callout__body">{props.children}</div>
      </details>
    </Show>
  );
}
