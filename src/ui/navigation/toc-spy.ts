import type { IslandEnhancer } from "../islands/mount-islands";

/** The section being read is the last one whose heading crossed the top band of the viewport. */
const READING_BAND = "-80px 0px -70% 0px";

/** Tolerance, in pixels, to consider that the page is scrolled to its bottom. */
const BOTTOM_TOLERANCE = 2;

function isScrolledToBottom(): boolean {
  return (
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_TOLERANCE
  );
}

/** Island enhancer: marks, in the table of contents, the section being read. */
export const enhance: IslandEnhancer = (element) => {
  const links = new Map(
    [...element.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((link) => [
      decodeURIComponent(link.hash.slice(1)),
      link,
    ]),
  );

  const markCurrent = (id: string) => {
    for (const [linkId, link] of links) {
      if (linkId === id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };

  // The last sections of a page may never reach the reading band: at the bottom, mark the last one.
  const lastId = [...links.keys()].at(-1);
  const markLastAtBottom = (): boolean => {
    if (!(lastId && isScrolledToBottom())) return false;
    markCurrent(lastId);
    return true;
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (markLastAtBottom()) return;
      const reached = entries.filter((entry) => entry.isIntersecting).at(-1);
      if (reached) markCurrent(reached.target.id);
    },
    { rootMargin: READING_BAND },
  );

  for (const id of links.keys()) {
    const heading = document.getElementById(id);
    if (heading) observer.observe(heading);
  }

  window.addEventListener("scroll", markLastAtBottom, { passive: true });
  markLastAtBottom();

  return () => {
    observer.disconnect();
    window.removeEventListener("scroll", markLastAtBottom);
  };
};
