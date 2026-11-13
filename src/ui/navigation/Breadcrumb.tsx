import { For, Show } from "solid-js";
import type { Crumb } from "@/modules/content";
import { Icon } from "../icons/Icon";

/** Situates the page from the home page (design system Breadcrumb). */
export function Breadcrumb(props: { readonly crumbs: readonly Crumb[] }) {
  return (
    <Show when={props.crumbs.length > 0}>
      <nav aria-label="Fil d'Ariane">
        <ol class="md-crumbs">
          <For each={props.crumbs}>
            {(crumb, index) => {
              const isCurrent = () => index() === props.crumbs.length - 1;
              return (
                <li>
                  <Show when={index() > 0}>
                    <Icon name="chevron-right" class="size-[14px]" />
                  </Show>
                  <Show
                    when={!isCurrent()}
                    fallback={<span aria-current="page">{crumb.label}</span>}
                  >
                    <a href={crumb.href}>{crumb.label}</a>
                  </Show>
                </li>
              );
            }}
          </For>
        </ol>
      </nav>
    </Show>
  );
}
