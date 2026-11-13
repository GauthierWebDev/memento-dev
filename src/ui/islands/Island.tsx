import type { JSX } from "solid-js";
import { DEFAULT_LOAD_STRATEGY, type IslandLoadStrategy } from "./load-strategy";

interface IslandProps {
  /** Key of the component in the island registry. */
  readonly name: string;
  /** Serializable props given to the component once mounted. */
  readonly props: Readonly<Record<string, unknown>>;
  readonly load?: IslandLoadStrategy;
  /** Keyboard shortcut (`mod+k`) clicking the control of `shortcutAction`, mounting the island if needed. */
  readonly shortcut?: { readonly keys: string; readonly action: string };
  /** Hides the fallback when JavaScript is unavailable, for controls that cannot work without it. */
  readonly requiresJavaScript?: boolean;
  /** Server-rendered fallback, replaced when the island mounts: it must work without JavaScript. */
  readonly children?: JSX.Element;
}

/**
 * Marks a part of an HTML-only page that becomes interactive in the browser.
 * Prefer the typed wrapper exported by each island over this generic component.
 */
export function Island(props: IslandProps) {
  return (
    // Solid sets properties on custom elements: `attr:` forces HTML attributes.
    <md-island
      attr:data-island={props.name}
      attr:data-props={JSON.stringify(props.props)}
      attr:data-load={props.load ?? DEFAULT_LOAD_STRATEGY}
      attr:data-requires-js={props.requiresJavaScript ? "" : undefined}
      attr:data-shortcut={props.shortcut?.keys}
      attr:data-shortcut-action={props.shortcut?.action}
    >
      {props.children}
    </md-island>
  );
}
