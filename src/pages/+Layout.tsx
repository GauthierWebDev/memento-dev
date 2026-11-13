import "@/ui/theme/app.css";
import type { JSX } from "solid-js";

export default function Layout(props: { children?: JSX.Element }) {
  return <main id="contenu">{props.children}</main>;
}
