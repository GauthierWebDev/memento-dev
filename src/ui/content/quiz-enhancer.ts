import type { IslandEnhancer } from "../islands/mount-islands";

function verdict(text: string): HTMLSpanElement {
  const element = document.createElement("span");
  element.className = "md-quiz__verdict";
  element.textContent = text;
  return element;
}

/**
 * Island enhancer: the choices of a quiz become buttons. Picking one tells
 * whether it is right (status message, words next to the choices, not only
 * colors) and reveals the explanation; the reader may pick again.
 */
export const enhance: IslandEnhancer = (element, props) => {
  const answer = String(props.answer);
  const status = element.querySelector('[role="status"]');
  const explanation = element.querySelector("details");
  // The fallback disclosure and answer line are replaced by the result message.
  for (const fallback of explanation?.querySelectorAll<HTMLElement>(
    "summary, .md-quiz__solution",
  ) ?? []) {
    fallback.hidden = true;
  }

  const choices = [...element.querySelectorAll<HTMLElement>("[data-choice]")];

  const select = (picked: HTMLElement) => {
    const pickedLetter = picked.dataset.choice;
    const isRight = pickedLetter === answer;

    for (const choice of choices) {
      const isPicked = choice === picked;
      const isAnswer = choice.dataset.choice === answer;
      choice.querySelector("button")?.setAttribute("aria-pressed", String(isPicked));
      choice.querySelector(".md-quiz__verdict")?.remove();
      delete choice.dataset.result;

      if (isAnswer) {
        choice.dataset.result = "correct";
        choice
          .querySelector("button")
          ?.append(verdict(isPicked ? "Bonne réponse, ta réponse" : "Bonne réponse"));
      } else if (isPicked) {
        choice.dataset.result = "incorrect";
        choice.querySelector("button")?.append(verdict("Ta réponse, incorrecte"));
      }
    }

    if (status) {
      status.textContent = isRight
        ? "Bonne réponse !"
        : `Ce n'est pas la bonne réponse : c'était la réponse ${answer}.`;
    }
    if (explanation) explanation.open = true;
  };

  for (const choice of choices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "md-quiz__choice";
    button.setAttribute("aria-pressed", "false");
    button.append(...choice.childNodes);
    button.addEventListener("click", () => select(choice));
    choice.append(button);
  }
};
