/*
 * Design system typefaces, self-hosted from public/fonts (no third-party font
 * service). The memento:font-subsets Vite plugin cuts each face down to the
 * characters of the site and renders fonts.generated.css.
 */

const PRINTABLE_ASCII = { first: 0x20, last: 0x7e };

const charactersBetween = ({ first, last }: { first: number; last: number }) =>
  String.fromCodePoint(...Array.from({ length: last - first + 1 }, (_, offset) => first + offset));

/** Characters of the site: printable ASCII and French text and typography. */
export const FONT_CHARSET = [
  charactersBetween(PRINTABLE_ASCII),
  "àâæçèéêëîïôœùûüÿÀÂÆÇÈÉÊËÎÏÔŒÙÛÜŸ",
  "«»‘’“”‹›–—…·•€×°→",
  // No-break spaces (French typography) and the joiners found inside emoji sequences.
  String.fromCodePoint(0x00a0, 0x202f, 0x200b, 0x200c, 0x200d),
  // Tabulations and line breaks: never drawn, but browsers pick a face for them too.
  String.fromCodePoint(0x09, 0x0a, 0x0d),
].join("");

/** Range of the Latin files (Fontsource "latin" subset). */
export const LATIN_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

/** Range of the extended Latin files (Fontsource "latin-ext" subset). */
export const LATIN_EXT_RANGE =
  "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";

/** OpenType features kept for text: kerning, standard ligatures, accents. */
const TEXT_FEATURES = ["kern", "liga", "ccmp", "locl", "mark", "mkmk"] as const;
/** Code is set without ligatures (font-variant-ligatures: none): only accents are kept. */
const CODE_FEATURES = ["ccmp", "locl", "mark", "mkmk"] as const;

export interface FontFaceDefinition {
  readonly family: string;
  readonly style: "normal" | "italic";
  /** Weights in use; a range for variable faces, whose other weights are dropped. */
  readonly weight: { readonly min: number; readonly max: number };
  /** File of public/fonts holding the Latin characters, the source of the subset. */
  readonly latinFile: string;
  /** File of public/fonts holding the extended Latin characters. */
  readonly latinExtFile: string;
  readonly features: readonly string[];
  /** Needed for the first paint: preloaded by the Head component. */
  readonly preload?: boolean;
}

export const isVariable = (face: FontFaceDefinition) => face.weight.min !== face.weight.max;

export const FONT_FACES: readonly FontFaceDefinition[] = [
  {
    family: "Instrument Serif",
    style: "normal",
    weight: { min: 400, max: 400 },
    latinFile: "instrument-serif-latin-400-normal.woff2",
    latinExtFile: "instrument-serif-latin-ext-400-normal.woff2",
    features: TEXT_FEATURES,
    preload: true,
  },
  {
    family: "Instrument Serif",
    style: "italic",
    weight: { min: 400, max: 400 },
    latinFile: "instrument-serif-latin-400-italic.woff2",
    latinExtFile: "instrument-serif-latin-ext-400-italic.woff2",
    features: TEXT_FEATURES,
  },
  {
    family: "Instrument Sans",
    style: "normal",
    weight: { min: 400, max: 700 },
    latinFile: "instrument-sans-latin-wght-normal.woff2",
    latinExtFile: "instrument-sans-latin-ext-wght-normal.woff2",
    features: TEXT_FEATURES,
    preload: true,
  },
  {
    family: "Instrument Sans",
    style: "italic",
    weight: { min: 400, max: 700 },
    latinFile: "instrument-sans-latin-wght-italic.woff2",
    latinExtFile: "instrument-sans-latin-ext-wght-italic.woff2",
    features: TEXT_FEATURES,
  },
  {
    family: "JetBrains Mono",
    style: "normal",
    weight: { min: 400, max: 700 },
    latinFile: "jetbrains-mono-latin-wght-normal.woff2",
    latinExtFile: "jetbrains-mono-latin-ext-wght-normal.woff2",
    features: CODE_FEATURES,
  },
  {
    family: "JetBrains Mono",
    style: "italic",
    weight: { min: 400, max: 700 },
    latinFile: "jetbrains-mono-latin-wght-italic.woff2",
    latinExtFile: "jetbrains-mono-latin-ext-wght-italic.woff2",
    features: CODE_FEATURES,
  },
];
