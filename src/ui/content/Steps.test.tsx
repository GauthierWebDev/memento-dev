import { render } from "@solidjs/testing-library";
import { expect, test } from "vitest";
import { Steps } from "./Steps";

test("styles the ordered list it wraps as numbered steps", () => {
  const { container } = render(() => (
    <Steps>
      <ol>
        <li>Installer Docker</li>
      </ol>
    </Steps>
  ));

  expect(container.querySelector(".md-steps > ol > li")).toHaveTextContent("Installer Docker");
});
