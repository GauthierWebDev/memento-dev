import "@/ui/theme/app.css";
import type { JSX } from "solid-js";
import { Footer } from "@/ui/layout/Footer";
import { PAGE_ID } from "@/ui/navigation/page-swap/apply-page";
import { SearchIsland } from "@/ui/search/SearchIsland";
import { ThemeToggleIsland } from "@/ui/theme/ThemeToggleIsland";

/**
 * Frame of every page; each page renders its own <main id="contenu">, within
 * the area the page-swap router replaces between the header and the footer.
 */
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
          <div class="flex items-center gap-2">
            <SearchIsland />
            <ThemeToggleIsland />
          </div>
        </div>
      </header>
      <div id={PAGE_ID} class="contents">
        {props.children}
      </div>
      <Footer />
    </>
  );
}
