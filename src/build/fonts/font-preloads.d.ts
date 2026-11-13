declare module "virtual:font-preloads" {
  /** URLs of the font subsets needed for the first paint (memento:font-subsets plugin). */
  const criticalFonts: readonly string[];
  export default criticalFonts;
}
