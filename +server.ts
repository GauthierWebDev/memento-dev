import type { Server } from "vike/types";
import { createApp } from "./src/server/app";
import { createContentSecurityPolicy } from "./src/server/content-security-policy";
import { responseHeaders } from "./src/server/response-headers";
import { readAnalyticsConfig } from "./src/ui/analytics/analytics-config";

const DEFAULT_PORT = 3000;
const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : DEFAULT_PORT;

const analytics = readAnalyticsConfig({
  VITE_UMAMI_SCRIPT_URL: import.meta.env.VITE_UMAMI_SCRIPT_URL,
  VITE_UMAMI_WEBSITE_ID: import.meta.env.VITE_UMAMI_WEBSITE_ID,
  VITE_E2E_FIXTURES: import.meta.env.VITE_E2E_FIXTURES,
});
const contentSecurityPolicy = createContentSecurityPolicy({
  analyticsOrigin: analytics ? new URL(analytics.scriptUrl).origin : undefined,
});

// https://vike.dev/server
export default {
  fetch: createApp().fetch,
  // Runs around the static files (pre-rendered pages, assets) and the application.
  // The policy is left out in development, where Vite injects its own scripts.
  middleware: import.meta.env.PROD ? [responseHeaders, contentSecurityPolicy] : [responseHeaders],
  prod: {
    port,
  },
} satisfies Server & { middleware: unknown[] };
