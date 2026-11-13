import type { JSX } from "solid-js";

/** A numbered procedure: wraps a Markdown ordered list, one action per item. */
export function Steps(props: { readonly children?: JSX.Element }) {
  return <div class="md-steps">{props.children}</div>;
}
