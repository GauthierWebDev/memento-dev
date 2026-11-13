import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import subsetFont from "subset-font";
import type { Plugin } from "vite";
import {
  FONT_CHARSET,
  FONT_FACES,
  type FontFaceDefinition,
  isVariable,
  LATIN_EXT_RANGE,
  LATIN_RANGE,
} from "../../ui/theme/font-faces";
import { renderFontsCss } from "./render-fonts-css";

/** Module exporting the URLs of the subsets to preload, for the Head component. */
export const FONT_PRELOADS_MODULE = "virtual:font-preloads";
const RESOLVED_FONT_PRELOADS_MODULE = `\0${FONT_PRELOADS_MODULE}`;
/** Public path of the subsets directory. */
const SUBSET_PUBLIC_PATH = "/fonts/subset";
const FINGERPRINT_LENGTH = 8;

export interface FontSubsetsOptions {
  /** Directory of the source font files, served as /fonts. */
  readonly fontsDir: string;
  /** Directory of the generated subsets, served as /fonts/subset. */
  readonly subsetDir: string;
  /** Path of the generated @font-face rules. */
  readonly cssOutput: string;
  readonly faces?: readonly FontFaceDefinition[];
}

export interface FontSubsets {
  readonly preloadUrls: readonly string[];
}

function writeIfChanged(path: string, content: Uint8Array | string): void {
  if (existsSync(path) && Buffer.from(readFileSync(path)).equals(Buffer.from(content))) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/**
 * Cuts a face down to the characters of the site, the OpenType features and
 * the weights in use. Hinting is dropped: browsers barely use it nowadays, and
 * the static faces (Instrument Serif) are only set at display sizes.
 */
function subsetFace(face: FontFaceDefinition, fontsDir: string): Promise<Buffer> {
  return subsetFont(readFileSync(join(fontsDir, face.latinFile)), FONT_CHARSET, {
    targetFormat: "woff2",
    keepFeatures: face.features,
    noHinting: true,
    variationAxes: isVariable(face) ? { wght: face.weight } : undefined,
  });
}

/** File name of a subset, fingerprinted with its content so that it can be cached for good. */
function subsetFileName(face: FontFaceDefinition, subset: Buffer): string {
  const fingerprint = createHash("sha256")
    .update(subset)
    .digest("hex")
    .slice(0, FINGERPRINT_LENGTH);
  return `${basename(face.latinFile, ".woff2")}.${fingerprint}.woff2`;
}

/**
 * Writes the subsets and their @font-face rules, leaving unchanged files
 * untouched and removing the subsets of previous generations.
 */
export async function writeFontSubsets(options: FontSubsetsOptions): Promise<FontSubsets> {
  const faces = options.faces ?? FONT_FACES;
  const subsets = await Promise.all(
    faces.map(async (face) => {
      const subset = await subsetFace(face, options.fontsDir);
      return { face, subset, fileName: subsetFileName(face, subset) };
    }),
  );

  for (const { subset, fileName } of subsets)
    writeIfChanged(join(options.subsetDir, fileName), subset);
  const current = new Set(subsets.map(({ fileName }) => fileName));
  for (const fileName of readdirSync(options.subsetDir)) {
    if (!current.has(fileName)) rmSync(join(options.subsetDir, fileName));
  }

  const subsetFaces = subsets.map(({ face, fileName }) => ({
    face,
    subsetUrl: `${SUBSET_PUBLIC_PATH}/${fileName}`,
  }));
  writeIfChanged(
    options.cssOutput,
    renderFontsCss(subsetFaces, {
      charset: FONT_CHARSET,
      latinRange: LATIN_RANGE,
      latinExtRange: LATIN_EXT_RANGE,
    }),
  );

  return {
    preloadUrls: subsetFaces.filter(({ face }) => face.preload).map(({ subsetUrl }) => subsetUrl),
  };
}

/**
 * Generates the font subsets and fonts.generated.css when the build or the dev
 * server starts, and exposes the subsets to preload as `virtual:font-preloads`.
 */
export function fontSubsets(options: FontSubsetsOptions): Plugin {
  const resolved = {
    ...options,
    fontsDir: resolve(options.fontsDir),
    subsetDir: resolve(options.subsetDir),
    cssOutput: resolve(options.cssOutput),
  };
  let generation: Promise<FontSubsets> | undefined;
  const generate = () => {
    generation ??= writeFontSubsets(resolved);
    return generation;
  };

  return {
    name: "memento:font-subsets",
    async buildStart() {
      generation = undefined;
      await generate();
    },
    resolveId(id) {
      return id === FONT_PRELOADS_MODULE ? RESOLVED_FONT_PRELOADS_MODULE : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_FONT_PRELOADS_MODULE) return undefined;
      const { preloadUrls } = await generate();
      return `export default ${JSON.stringify(preloadUrls)};`;
    },
  };
}
