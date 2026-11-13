import type { JSX } from "solid-js";
import { Island } from "../islands/Island";

interface TabsProps {
  /** Accessible name of the tab list. */
  readonly label: string;
  readonly children?: JSX.Element;
}

/**
 * Equivalent variants of the same content (design system Tabs): panels become
 * tabs as the page loads; without JavaScript they follow each other.
 */
export function Tabs(props: TabsProps) {
  return (
    <Island name="tabs" props={{ label: props.label }} load="load">
      <div class="md-tabs__panels">{props.children}</div>
    </Island>
  );
}

/** A panel of Tabs, named by its label. */
export function Tab(props: { readonly label: string; readonly children?: JSX.Element }) {
  return (
    <div class="md-tab-panel" data-tab-label={props.label}>
      <p class="md-tab-panel__label">{props.label}</p>
      {props.children}
    </div>
  );
}
