import { Show } from "solid-js";
import type { PageLink } from "@/modules/content";
import { Icon } from "../icons/Icon";

interface PaginationProps {
  readonly previous?: PageLink | undefined;
  readonly next?: PageLink | undefined;
}

/** Links to the previous and next pages of the reading order. */
export function Pagination(props: PaginationProps) {
  return (
    <Show when={props.previous || props.next}>
      <nav class="md-pagination" aria-label="Pages précédente et suivante">
        <Show when={props.previous}>
          {(previous) => (
            <a href={previous().href} rel="prev" class="md-pagination__link">
              <span class="md-pagination__direction">
                <Icon name="arrow-right" class="size-[14px] rotate-180" />
                Page précédente<span class="sr-only"> :</span>
              </span>
              <span>{previous().label}</span>
            </a>
          )}
        </Show>
        <Show when={props.next}>
          {(next) => (
            <a href={next().href} rel="next" class="md-pagination__link md-pagination__link--next">
              <span class="md-pagination__direction">
                Page suivante<span class="sr-only"> :</span>
                <Icon name="arrow-right" class="size-[14px]" />
              </span>
              <span>{next().label}</span>
            </a>
          )}
        </Show>
      </nav>
    </Show>
  );
}
