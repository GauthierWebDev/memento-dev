import { For, type JSX } from "solid-js";
import { Icon } from "../icons/Icon";
import { Island } from "../islands/Island";
import { InlineCode } from "./InlineCode";

interface QuizProps {
  /** The question; `backticks` mark inline code. */
  readonly question: string;
  /** The choices, lettered A, B, C… in this order; `backticks` mark inline code. */
  readonly choices: readonly string[];
  /** Letter of the right choice. */
  readonly answer: string;
  /** Explanation of the answer, revealed once the reader has answered. */
  readonly children?: JSX.Element;
}

const letterOf = (index: number) => String.fromCharCode("A".charCodeAt(0) + index);

/**
 * A multiple choice question (a question callout). Readers pick a choice and
 * get the result with its explanation; without JavaScript the answer stays
 * behind « Voir la réponse ».
 */
export function Quiz(props: QuizProps) {
  return (
    <div class="md-callout md-callout--question md-quiz" role="note">
      <Icon name="question" class="md-callout__icon" />
      <p class="md-callout__title">
        <span class="sr-only">Question : </span>
        <InlineCode text={props.question} />
      </p>
      <div class="md-callout__body">
        <Island name="quiz" props={{ answer: props.answer }} load="load">
          <ol class="md-quiz__choices">
            <For each={props.choices}>
              {(choice, index) => (
                <li data-choice={letterOf(index())}>
                  <span class="md-quiz__letter">{letterOf(index())}</span>
                  <span>
                    <InlineCode text={choice} />
                  </span>
                </li>
              )}
            </For>
          </ol>
          <p class="md-quiz__result" role="status" />
          <details class="md-quiz__answer">
            <summary class="md-quiz__reveal">Voir la réponse</summary>
            <p class="md-quiz__solution">Bonne réponse : {props.answer}</p>
            {props.children}
          </details>
        </Island>
      </div>
    </div>
  );
}
