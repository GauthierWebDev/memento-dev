import { createUniqueId, For, Show } from "solid-js";
import type { CurrentNavigationItem, CurrentNavigationSection } from "@/modules/content";
import { Icon } from "../icons/Icon";

export const SIDEBAR_ID = "navigation";

function NavigationLinks(props: {
  readonly items: readonly CurrentNavigationItem[];
  readonly labelledBy?: string;
}) {
  return (
    <ul aria-labelledby={props.labelledBy}>
      <For each={props.items}>
        {(item) => (
          <li>
            <a href={item.href} aria-current={item.isCurrent ? "page" : undefined}>
              {item.label}
            </a>
            <Show when={(item.isCurrent || item.isExpanded) && item.children.length > 0}>
              <NavigationLinks items={item.children} />
            </Show>
          </li>
        )}
      </For>
    </ul>
  );
}

/**
 * Main navigation (design system Sidebar). On narrow screens it is a native
 * popover drawer, opened by MenuButton: it works without JavaScript.
 */
export function Sidebar(props: { readonly sections: readonly CurrentNavigationSection[] }) {
  return (
    <nav id={SIDEBAR_ID} class="md-sidebar" aria-label="Navigation principale" popover="auto">
      <button
        type="button"
        class="md-sidebar__close"
        popovertarget={SIDEBAR_ID}
        popovertargetaction="hide"
      >
        <Icon name="chevron-right" class="size-[16px] rotate-180" />
        Fermer le menu
      </button>
      <For each={props.sections}>
        {(section) => {
          const titleId = createUniqueId();
          return (
            <div class="md-sidebar__group">
              <p id={titleId} class="md-sidebar__title">
                {section.label}
              </p>
              <NavigationLinks items={section.items} labelledBy={titleId} />
            </div>
          );
        }}
      </For>
    </nav>
  );
}

/** Opens the navigation drawer on narrow screens. */
export function MenuButton() {
  return (
    <button type="button" class="md-menu-button" popovertarget={SIDEBAR_ID}>
      <Icon name="menu" class="size-[20px]" />
      Menu
    </button>
  );
}
