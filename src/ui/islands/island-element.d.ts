import "solid-js";

declare module "solid-js" {
  namespace JSX {
    interface IntrinsicElements {
      /** Container of an island: see Island.tsx and mount-islands.ts. */
      "md-island": HTMLAttributes<HTMLElement>;
    }
  }
}
