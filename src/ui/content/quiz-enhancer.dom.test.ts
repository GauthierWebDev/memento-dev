import { afterEach, describe, expect, test } from "vitest";
import { enhance } from "./quiz-enhancer";

function setUp(): HTMLElement {
  document.body.innerHTML = `
    <md-island>
      <ol class="md-quiz__choices">
        <li data-choice="A"><span class="md-quiz__letter">A</span> 4, 2, 1, 3</li>
        <li data-choice="B"><span class="md-quiz__letter">B</span> 2, 4, 1, 3</li>
        <li data-choice="C"><span class="md-quiz__letter">C</span> 1, 2, 3, 4</li>
      </ol>
      <p class="md-quiz__result" role="status"></p>
      <details class="md-quiz__answer"><summary>Voir la réponse</summary><p class="md-quiz__solution">Bonne réponse : B</p><p>Explication</p></details>
    </md-island>`;
  const island = document.querySelector("md-island") as HTMLElement;
  enhance(island, { answer: "B" });
  return island;
}

const choiceButton = (island: HTMLElement, letter: string) =>
  island.querySelector<HTMLButtonElement>(`[data-choice="${letter}"] button`) as HTMLButtonElement;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("quiz enhancer", () => {
  test("turns every choice into a button, keeping its letter and text", () => {
    const island = setUp();

    expect(choiceButton(island, "A")).toHaveTextContent("A 4, 2, 1, 3");
    expect(choiceButton(island, "A")).toHaveAttribute("aria-pressed", "false");
  });

  test("hides the fallback disclosure and answer line: the result message replaces them", () => {
    const island = setUp();

    choiceButton(island, "A").click();

    expect(island.querySelector("details")).toHaveAttribute("open");
    expect(island.querySelector("summary")).not.toBeVisible();
    expect(island.querySelector(".md-quiz__solution")).not.toBeVisible();
    expect(island.querySelector("details")).toHaveTextContent("Explication");
  });

  test("congratulates a right answer and reveals the explanation", () => {
    const island = setUp();

    choiceButton(island, "B").click();

    expect(island.querySelector('[role="status"]')).toHaveTextContent("Bonne réponse !");
    expect(choiceButton(island, "B")).toHaveAttribute("aria-pressed", "true");
    expect(island.querySelector('[data-choice="B"]')).toHaveAttribute("data-result", "correct");
    expect(island.querySelector("details")).toHaveAttribute("open");
  });

  test("gives the right answer after a wrong one, marking both", () => {
    const island = setUp();

    choiceButton(island, "A").click();

    expect(island.querySelector('[role="status"]')).toHaveTextContent(
      "Ce n'est pas la bonne réponse : c'était la réponse B.",
    );
    expect(island.querySelector('[data-choice="A"]')).toHaveAttribute("data-result", "incorrect");
    expect(island.querySelector('[data-choice="B"]')).toHaveAttribute("data-result", "correct");
    expect(island.querySelector('[data-choice="C"]')).not.toHaveAttribute("data-result");
  });

  test("names the result of a choice in words, not only with colors", () => {
    const island = setUp();

    choiceButton(island, "A").click();

    expect(island.querySelector('[data-choice="A"] .md-quiz__verdict')).toHaveTextContent(
      "Ta réponse, incorrecte",
    );
    expect(island.querySelector('[data-choice="B"] .md-quiz__verdict')).toHaveTextContent(
      "Bonne réponse",
    );
  });

  test("lets the reader change their answer", () => {
    const island = setUp();

    choiceButton(island, "A").click();
    choiceButton(island, "B").click();

    expect(choiceButton(island, "A")).toHaveAttribute("aria-pressed", "false");
    expect(island.querySelector('[data-choice="A"]')).not.toHaveAttribute("data-result");
    expect(island.querySelectorAll(".md-quiz__verdict")).toHaveLength(1);
    expect(island.querySelector('[role="status"]')).toHaveTextContent("Bonne réponse !");
  });
});
