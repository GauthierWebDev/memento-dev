import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Quiz } from "./Quiz";

function renderQuiz() {
  return render(() => (
    <Quiz
      question="Quelle est la signature d'un `reducer` ?"
      choices={["`(state, action) => {}`", "`(action, state) => {}`"]}
      answer="A"
    >
      On récupère l'état puis l'action.
    </Quiz>
  ));
}

describe("Quiz", () => {
  test("is a question callout titled with the question", () => {
    renderQuiz();
    const note = screen.getByRole("note");

    expect(note).toHaveClass("md-callout--question");
    expect(note.querySelector(".md-callout__title")).toHaveTextContent(
      "Question : Quelle est la signature d'un reducer ?",
    );
    expect(note.querySelector(".md-callout__title code")).toHaveTextContent("reducer");
  });

  test("lists the choices with their letters", () => {
    renderQuiz();

    const choices = screen.getAllByRole("listitem");
    expect(choices.map((choice) => choice.textContent)).toEqual([
      "A(state, action) => {}",
      "B(action, state) => {}",
    ]);
    expect(choices[0]?.querySelector("code")).toHaveTextContent("(state, action) => {}");
  });

  test("keeps the answer and its explanation behind « Voir la réponse » without JavaScript", () => {
    renderQuiz();
    const details = screen.getByRole("note").querySelector("details");

    expect(details?.querySelector("summary")).toHaveTextContent("Voir la réponse");
    expect(details).toHaveTextContent("Bonne réponse : A");
    expect(details).toHaveTextContent("On récupère l'état puis l'action.");
  });

  test("becomes interactive through the quiz island, which knows the answer", () => {
    const { container } = renderQuiz();
    const island = container.querySelector("md-island");

    expect(island).toHaveAttribute("data-island", "quiz");
    expect(JSON.parse(island?.getAttribute("data-props") ?? "")).toEqual({ answer: "A" });
  });
});
