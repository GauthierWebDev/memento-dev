import { Icon } from "../icons/Icon";

export const TOGGLE_THEME_ACTION = "toggle-theme";

interface ThemeToggleButtonProps {
  /** Whether the dark theme is active; unknown on the server. */
  readonly pressed?: boolean;
  readonly onClick?: () => void;
}

/** Presentation shared by the server fallback and the live island. */
export function ThemeToggleButton(props: ThemeToggleButtonProps) {
  return (
    <button
      type="button"
      class="inline-flex size-[36px] items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink aria-pressed:text-ink"
      aria-pressed={props.pressed === undefined ? undefined : props.pressed}
      data-island-action={TOGGLE_THEME_ACTION}
      onClick={() => props.onClick?.()}
    >
      <Icon name="moon" class="size-[20px]" />
      <span class="sr-only">Thème sombre</span>
    </button>
  );
}
