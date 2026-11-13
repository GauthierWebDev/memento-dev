import type { Config } from "vike/types";

export default {
  // HTML only: the page is never loaded nor rendered in the browser; interactivity
  // comes from islands mounted on demand by +client.ts.
  meta: {
    Page: { env: { server: true, client: false } },
  },
  prerender: true,
} satisfies Config;
