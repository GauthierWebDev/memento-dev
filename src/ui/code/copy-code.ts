import type { IslandEnhancer } from "../islands/mount-islands";

const FEEDBACK_DURATION_MS = 2_000;

/** Island enhancer: copies the code of the surrounding block and announces it. */
export const enhance: IslandEnhancer = (element) => {
  const button = element.querySelector("button");
  const status = element.querySelector('[role="status"]');
  if (!(button && status)) return;

  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  const showFeedback = (message: string, copied: boolean) => {
    clearTimeout(resetTimer);
    status.textContent = message;
    button.toggleAttribute("data-copied", copied);
    resetTimer = setTimeout(() => {
      status.textContent = "";
      button.removeAttribute("data-copied");
    }, FEEDBACK_DURATION_MS);
  };

  button.addEventListener("click", async () => {
    const code = element.closest("figure")?.querySelector("pre")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      showFeedback("Code copié", true);
    } catch {
      showFeedback("Copie impossible", false);
    }
  });
};
