declare module "subset-font" {
  interface SubsetFontOptions {
    readonly targetFormat?: "sfnt" | "woff" | "woff2" | "truetype";
    /** OpenType feature tags to keep; every feature is kept when omitted. */
    readonly keepFeatures?: readonly string[] | undefined;
    readonly noHinting?: boolean;
    /** Axes pinned to a value or restricted to a range. */
    readonly variationAxes?:
      | Readonly<Record<string, number | { readonly min: number; readonly max: number }>>
      | undefined;
  }

  export default function subsetFont(
    font: Uint8Array,
    text: string,
    options?: SubsetFontOptions,
  ): Promise<Buffer>;
}
