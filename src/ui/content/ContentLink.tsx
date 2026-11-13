import { type JSX, Show, splitProps } from "solid-js";
import { Icon } from "../icons/Icon";

const EXTERNAL_URL = /^https?:\/\//;

type ContentLinkProps = JSX.AnchorHTMLAttributes<HTMLAnchorElement> & { readonly href: string };

/** Links written in the documents; outgoing ones carry the external icon. */
export function ContentLink(props: ContentLinkProps) {
  const [local, anchorProps] = splitProps(props, ["children"]);
  const isExternal = () => EXTERNAL_URL.test(props.href);

  return (
    <a {...anchorProps}>
      {local.children}
      <Show when={isExternal()}>
        <Icon name="external" class="ms-[2px] inline size-[0.9em] align-[-0.1em]" />
      </Show>
    </a>
  );
}
