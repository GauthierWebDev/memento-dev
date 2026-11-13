import type { JSX } from "solid-js";
import { Tabs } from "../content/Tabs";

interface CodeTabsProps {
  /** Accessible name of the tab list. */
  readonly label?: string;
  /** Code blocks: each one becomes a tab named after its file. */
  readonly children?: JSX.Element;
}

/** Equivalent code blocks shown as tabs; stacked when JavaScript is unavailable. */
export function CodeTabs(props: CodeTabsProps) {
  return <Tabs label={props.label ?? "Fichiers de l'exemple"}>{props.children}</Tabs>;
}
