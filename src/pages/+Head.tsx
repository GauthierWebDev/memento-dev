import { AnalyticsScript } from "@/ui/analytics/AnalyticsScript";
import { readAnalyticsConfig } from "@/ui/analytics/analytics-config";
import { THEME_BOOTSTRAP_SCRIPT } from "@/ui/theme/theme-preference";

// Variables are read one by one: Vite only replaces static `import.meta.env.NAME` accesses.
const analyticsConfig = readAnalyticsConfig({
  VITE_UMAMI_SCRIPT_URL: import.meta.env.VITE_UMAMI_SCRIPT_URL,
  VITE_UMAMI_WEBSITE_ID: import.meta.env.VITE_UMAMI_WEBSITE_ID,
  VITE_E2E_FIXTURES: import.meta.env.VITE_E2E_FIXTURES,
});

/** Fonts needed for the first paint: body text and level-one titles. */
const CRITICAL_FONTS = [
  "/fonts/instrument-sans-latin-wght-normal.woff2",
  "/fonts/instrument-serif-latin-400-normal.woff2",
];

export default function Head() {
  return (
    <>
      <script innerHTML={THEME_BOOTSTRAP_SCRIPT} />
      {CRITICAL_FONTS.map((href) => (
        <link rel="preload" href={href} as="font" type="font/woff2" crossorigin="anonymous" />
      ))}
      <AnalyticsScript config={analyticsConfig} />
    </>
  );
}
