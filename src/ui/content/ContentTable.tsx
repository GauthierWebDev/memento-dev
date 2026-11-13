import type { JSX } from "solid-js";

/** Tables scroll horizontally on narrow screens, also with the keyboard. */
export function ContentTable(props: JSX.HTMLAttributes<HTMLTableElement>) {
  return (
    // Focusable so that the keyboard can scroll it (RGAA 12.13).
    <section class="md-table-wrap" aria-label="Tableau" tabindex="0">
      <table {...props} />
    </section>
  );
}
