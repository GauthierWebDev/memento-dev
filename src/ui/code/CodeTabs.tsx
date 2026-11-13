import type { JSX } from "solid-js";
import { Island } from "../islands/Island";

interface CodeTabsProps {
  /** Accessible name of the tab list. */
  readonly label?: string;
  /** Code blocks: each one becomes a tab named after its file. */
  readonly children?: JSX.Element;
}

/** Equivalent code blocks shown as tabs; stacked when JavaScript is unavailable. */
export function CodeTabs(props: CodeTabsProps) {
  return (
    <Island name="code-tabs" props={{ label: props.label ?? "Fichiers de l'exemple" }} load="load">
      <div class="md-code-tabs">{props.children}</div>
    </Island>
  );
}
