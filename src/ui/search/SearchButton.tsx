import { Icon } from "../icons/Icon";

export const OPEN_SEARCH_ACTION = "open-search";

/** Opens the search palette (design system SearchField, as a button). */
export function SearchButton(props: { readonly onClick?: () => void }) {
  return (
    <button
      type="button"
      class="md-search-button"
      data-island-action={OPEN_SEARCH_ACTION}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => props.onClick?.()}
    >
      <Icon name="search" class="size-[18px] shrink-0" />
      <span class="md-search-button__label">Rechercher</span>
      {/* Announced through aria-keyshortcuts: hidden from assistive technologies. */}
      <span class="md-search-button__shortcut" aria-hidden="true">
        Ctrl K
      </span>
    </button>
  );
}
