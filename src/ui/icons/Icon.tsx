import { ICON_PATHS, type IconName } from "./icon-paths";

interface IconProps {
  readonly name: IconName;
  readonly class?: string;
}

/** Decorative icon: its meaning is always carried by a neighbouring text. */
export function Icon(props: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={props.class ?? "size-[1.15em] shrink-0"}
      innerHTML={ICON_PATHS[props.name]}
    />
  );
}
