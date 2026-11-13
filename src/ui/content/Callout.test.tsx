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

  test("hides the answer of a question behind « Voir la réponse », without JavaScript", () => {
    render(() => (
      <Callout type="question" title="Pourquoi unknown est-il plus sûr que any ?">
        Il oblige à vérifier le type.
      </Callout>
    ));
    const note = screen.getByRole("note");
    const details = note.querySelector("details");

    expect(note.querySelector(".md-callout__title")).toHaveTextContent(
      "Question : Pourquoi unknown est-il plus sûr que any ?",
    );
    expect(details?.querySelector("summary")).toHaveTextContent("Voir la réponse");
    expect(details).toHaveTextContent("Il oblige à vérifier le type.");
    expect(details).not.toHaveAttribute("open");
  });

  test("can fold its body behind « Lire la suite » while its title stays visible", () => {
    render(() => (
      <Callout title="Pour aller plus loin" collapsible>
        Détails
      </Callout>
    ));
    const note = screen.getByRole("note");

    expect(note.querySelector(".md-callout__title")).toHaveTextContent(
      "Note : Pour aller plus loin",
    );
    expect(note.querySelector("details summary")).toHaveTextContent("Lire la suite");
    expect(note.querySelector("details")).toHaveTextContent("Détails");
  });

  test("shows its body directly when it is not collapsible", () => {
    render(() => <Callout type="tip">Contenu</Callout>);

    expect(screen.getByRole("note").querySelector("details")).toBeNull();
  });

  test("shows the choices of a quiz question directly when it is not collapsible", () => {
    render(() => (
      <Callout type="question" title="Quel est l'ordre des messages ?" collapsible={false}>
        A - 4, 2, 1, 3
      </Callout>
    ));
    const note = screen.getByRole("note");

    expect(note.querySelector("details")).toBeNull();
    expect(note).toHaveTextContent("A - 4, 2, 1, 3");
  });
});
