import { For } from "solid-js";

/** Renders a plain string where `backticks` mark inline code, as in Markdown. */
export function InlineCode(props: { readonly text: string }) {
  const parts = () => props.text.split(/(`[^`]+`)/).filter(Boolean);

  return (
    <For each={parts()}>
      {(part) => (part.startsWith("`") ? <code>{part.slice(1, -1)}</code> : part)}
    </For>
  );
}
