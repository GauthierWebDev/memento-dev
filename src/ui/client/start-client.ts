import { unmountIslands } from "@/ui/islands/mount-islands";
import { startIslands } from "@/ui/islands/start-islands";
import { startPageSwap } from "@/ui/navigation/page-swap";

/**
 * Client entry of every page, the only JavaScript loaded upfront: mounts the
 * islands, then those of each page reached through the page-swap router.
 */
export function startClient(): void {
  startIslands();
  startPageSwap({ onLeave: unmountIslands, onEnter: startIslands });
}
