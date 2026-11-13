import { type JSX, splitProps } from "solid-js";

type ContentTableProps = JSX.HTMLAttributes<HTMLTableElement> & {
  /** Name of the scrollable group, ideally the table caption. */
  readonly label?: string | undefined;
};

/**
 * Tables scroll horizontally on narrow screens, also with the keyboard
 * (RGAA 12.13). The container is a named group rather than a region, so that
 * a page can hold several tables without duplicated landmarks.
 */
export function ContentTable(props: ContentTableProps) {
  const [local, tableProps] = splitProps(props, ["label"]);

  return (
    // Focusable: a scrollable container must be reachable with the keyboard.
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would group form controls, not a scrollable table.
    <div class="md-table-wrap" role="group" aria-label={local.label ?? "Tableau"} tabindex="0">
      <table {...tableProps} />
    </div>
  );
}
