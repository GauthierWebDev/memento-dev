import { Icon } from "../icons/Icon";
import { Island } from "../islands/Island";

/** Copy button of a code block: hidden without JavaScript, wired on first interaction. */
export function CopyCodeButton() {
  return (
    <Island name="copy-code" props={{}} requiresJavaScript>
      <button type="button" class="md-copy group" data-island-action="copy-code">
        <Icon name="copy" class="size-[16px] group-data-copied:hidden" />
        <Icon name="check" class="hidden size-[16px] group-data-copied:block" />
        <span class="sr-only">Copier le code</span>
      </button>
      <span role="status" class="sr-only" />
    </Island>
  );
}
