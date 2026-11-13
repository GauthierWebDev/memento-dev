import { type JSX, Show, splitProps } from "solid-js";
import { Icon } from "../icons/Icon";
import { CopyCodeButton } from "./CopyCodeButton";

const SHELL_LANGUAGES = new Set(["bash", "sh", "shell", "zsh", "powershell"]);
const PLAIN_TEXT = "text";

type CodeBlockProps = JSX.HTMLAttributes<HTMLPreElement> & {
  readonly "data-language"?: string;
  readonly "data-title"?: string;
};

/** Replaces the <pre> rendered by the build-time highlighter (design system CodeBlock). */
export function CodeBlock(props: CodeBlockProps) {
  const [local, preProps] = splitProps(props, ["data-language", "data-title", "children"]);
  const language = () => local["data-language"] ?? PLAIN_TEXT;
  const isShell = () => SHELL_LANGUAGES.has(language());
  const caption = () => local["data-title"] ?? (isShell() ? "Terminal" : "");

  return (
    <figure class="md-codeblock">
      <figcaption class="md-codeblock__bar">
        <Icon name={isShell() ? "terminal" : "file"} class="size-[16px] text-ink-subtle" />
        <span class="md-codeblock__title">{caption()}</span>
        <Show when={language() !== PLAIN_TEXT}>
          <span class="md-codeblock__lang">{language()}</span>
        </Show>
        <CopyCodeButton />
      </figcaption>
      <pre {...preProps} data-language={language()}>
        {local.children}
      </pre>
    </figure>
  );
}
