/**
 * When an island is mounted in the browser:
 * - `load`: as soon as the page loads;
 * - `idle`: when the browser is idle;
 * - `visible`: when it enters the viewport;
 * - `interaction`: on the first pointer hover or keyboard focus.
 */
export type IslandLoadStrategy = "load" | "idle" | "visible" | "interaction";

export const DEFAULT_LOAD_STRATEGY: IslandLoadStrategy = "interaction";
