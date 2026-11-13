import { For, Show } from "solid-js";
import type { TableOfContentsEntry } from "@/modules/content";
import { Island } from "../islands/Island";

function Entries(props: {
  readonly entries: readonly TableOfContentsEntry[];
  readonly nested?: boolean;
}) {
  return (
    <ol class={props.nested ? "md-toc__sub" : undefined}>
      <For each={props.entries}>
        {(entry) => (
          <li>
            <a href={`#${entry.id}`}>{entry.label}</a>
            <Show when={entry.children.length > 0}>
              <Entries entries={entry.children} nested />
            </Show>
          </li>
        )}
      </For>
    </ol>
  );
}

/** « Sur cette page »: the sections of the page; the one being read is marked once idle. */
export function TableOfContents(props: { readonly entries: readonly TableOfContentsEntry[] }) {
  return (
    <Show when={props.entries.length > 0}>
      <Island name="toc-spy" props={{}} load="idle">
        <nav class="md-toc" aria-label="Sur cette page">
          <p class="md-toc__title" aria-hidden="true">
            Sur cette page
          </p>
          <Entries entries={props.entries} />
        </nav>
      </Island>
    </Show>
  );
}
