import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { enhance } from "./copy-code";

let writeText: ReturnType<typeof vi.fn>;

function setUp(): { island: HTMLElement; button: HTMLButtonElement; status: HTMLElement } {
  document.body.innerHTML = `
    <figure>
      <figcaption>
        <md-island>
          <button type="button" data-island-action="copy-code">Copier le code</button>
          <span role="status"></span>
        </md-island>
      </figcaption>
      <pre><code><span class="line">const a = 1;</span>
<span class="line">const b = 2;</span></code></pre>
    </figure>`;
  const island = document.querySelector("md-island") as HTMLElement;
  enhance(island, {});
  return {
    island,
    button: island.querySelector("button") as HTMLButtonElement,
    status: island.querySelector('[role="status"]') as HTMLElement,
  };
}

beforeEach(() => {
  writeText = vi.fn(async () => undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("copy-code enhancer", () => {
  test("copies the code of its block", async () => {
    const { button } = setUp();

    button.click();

    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("const a = 1;\nconst b = 2;"));
  });

  test("announces the copy to assistive technologies (RGAA 7.5)", async () => {
    const { button, status } = setUp();

    button.click();

    await vi.waitFor(() => expect(status).toHaveTextContent("Code copié"));
    expect(button).toHaveAttribute("data-copied");
  });

  test("returns to its initial state after a moment", async () => {
    vi.useFakeTimers();
    const { button, status } = setUp();

    button.click();
    await vi.waitFor(() => expect(status).toHaveTextContent("Code copié"));
    vi.advanceTimersByTime(2_000);

    expect(status).toBeEmptyDOMElement();
    expect(button).not.toHaveAttribute("data-copied");
  });

  test("announces a failure when the clipboard is unavailable", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"));
    const { button, status } = setUp();

    button.click();

    await vi.waitFor(() => expect(status).toHaveTextContent("Copie impossible"));
    expect(button).not.toHaveAttribute("data-copied");
  });
});
