import { fetchPage } from "./fetch-page";
import {
  createPageSwapRouter,
  type PageSwapRouter,
  type PageSwapRouterOptions,
} from "./page-swap-router";

let router: PageSwapRouter | undefined;

/** Starts the navigation between pages without document loads (once per document). */
export function startPageSwap(hooks: Pick<PageSwapRouterOptions, "onLeave" | "onEnter">): void {
  if (router) return;
  router = createPageSwapRouter({
    fetchPage,
    fallback: (url) => location.assign(url.href),
    ...hooks,
  });
  router.start();
}

/** Opens a page of the site, through the page-swap router once it is started. */
export function navigateTo(url: string): void {
  if (router) void router.navigate(url);
  else location.assign(url);
}
