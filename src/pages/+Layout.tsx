import "@/ui/theme/app.css";
import type { JSX } from "solid-js";
import { ThemeToggleIsland } from "@/ui/theme/ThemeToggleIsland";

export default function Layout(props: { children?: JSX.Element }) {
  return (
    <>
      <a
        href="#contenu"
        class="sr-only rounded-sm bg-accent px-4 py-2 text-label text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Aller au contenu
      </a>
      <header class="sticky top-0 z-40 border-line border-b bg-bg">
        <div class="mx-auto flex h-header max-w-[1320px] items-center justify-between gap-4 px-5">
          <a href="/" class="font-display text-[28px] text-ink leading-none">
            Memento <em class="text-bone-ink">Dev</em>
          </a>
          <ThemeToggleIsland />
        </div>
      </header>
      <main id="contenu" tabindex="-1" class="mx-auto max-w-content px-5 py-8 focus:outline-none">
        {props.children}
      </main>
    </>
  );
}
