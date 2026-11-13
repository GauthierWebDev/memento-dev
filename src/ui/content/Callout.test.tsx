import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Callout } from "./Callout";

describe("Callout", () => {
  test("is a note titled with its level by default", () => {
    render(() => <Callout>Contenu</Callout>);
    const note = screen.getByRole("note");

    expect(note).toHaveTextContent("Note");
    expect(note).toHaveTextContent("Contenu");
    expect(note).toHaveClass("md-callout--note");
  });

  test.each([
    ["tip", "Astuce"],
    ["warning", "Attention"],
    ["question", "Question"],
    ["danger", "Danger"],
  ] as const)("names the %s level %s", (type, label) => {
    render(() => <Callout type={type}>Contenu</Callout>);

    expect(screen.getByRole("note")).toHaveTextContent(label);
  });

  test("keeps the level word for assistive technologies when a custom title is given", () => {
    render(() => (
      <Callout type="warning" title="Fichiers JavaScript dans le head">
        Contenu
      </Callout>
    ));
    const title = screen.getByRole("note").querySelector(".md-callout__title");

    expect(title).toHaveTextContent("Attention : Fichiers JavaScript dans le head");
    expect(title?.querySelector(".sr-only")).toHaveTextContent("Attention :");
  });

  test("can be collapsed with a native disclosure, without JavaScript", () => {
    const { container } = render(() => (
      <Callout title="Pour aller plus loin" collapsible>
        Détails
      </Callout>
    ));
    const details = container.querySelector("details");

    expect(details).toHaveClass("md-callout");
    expect(details?.querySelector("summary")).toHaveTextContent("Note : Pour aller plus loin");
    expect(details).not.toHaveAttribute("open");
  });
});
