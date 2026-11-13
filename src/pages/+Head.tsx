import { THEME_BOOTSTRAP_SCRIPT } from "@/ui/theme/theme-preference";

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
    </>
  );
}
