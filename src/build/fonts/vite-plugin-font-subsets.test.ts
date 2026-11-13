import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import type { FontFaceDefinition } from "@/ui/theme/font-faces";
import { fontSubsets, writeFontSubsets } from "./vite-plugin-font-subsets";

const SERIF: FontFaceDefinition = {
  family: "Instrument Serif",
  style: "normal",
  weight: { min: 400, max: 400 },
  latinFile: "instrument-serif-latin-400-normal.woff2",
  latinExtFile: "instrument-serif-latin-ext-400-normal.woff2",
  features: ["kern"],
  preload: true,
};

let workspace: string;
let options: Parameters<typeof writeFontSubsets>[0];

beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), "font-subsets-"));
  const fontsDir = join(workspace, "fonts");
  mkdirSync(fontsDir);
  copyFileSync(join("public/fonts", SERIF.latinFile), join(fontsDir, SERIF.latinFile));
  options = {
    fontsDir,
    subsetDir: join(fontsDir, "subset"),
    cssOutput: join(workspace, "theme", "fonts.generated.css"),
    faces: [SERIF],
  };
});

const subsetFiles = () => readdirSync(options.subsetDir);
const subsetPath = () => join(options.subsetDir, subsetFiles()[0] as string);

describe("writeFontSubsets", () => {
  test("writes a subset of each face, much lighter than its Latin file", async () => {
    await writeFontSubsets(options);

    const sourceSize = statSync(join(options.fontsDir, SERIF.latinFile)).size;
    expect(statSync(subsetPath()).size).toBeLessThan(sourceSize * 0.7);
    expect(readFileSync(subsetPath()).subarray(0, 4).toString("latin1")).toBe("wOF2");
  });

  test("names each subset after its content, so that it can be cached for good", async () => {
    await writeFontSubsets(options);

    expect(subsetFiles()).toEqual([
      expect.stringMatching(/^instrument-serif-latin-400-normal\.[0-9a-f]{8}\.woff2$/),
    ]);
  });

  test("writes the @font-face rules of the faces, pointing to their subsets", async () => {
    await writeFontSubsets(options);

    expect(readFileSync(options.cssOutput, "utf8")).toContain(
      `url("/fonts/subset/${subsetFiles()[0]}")`,
    );
  });

  test("returns the subsets to preload", async () => {
    const { preloadUrls } = await writeFontSubsets(options);

    expect(preloadUrls).toEqual([`/fonts/subset/${subsetFiles()[0]}`]);
  });

  test("removes the subsets of previous generations", async () => {
    mkdirSync(options.subsetDir, { recursive: true });
    writeFileSync(
      join(options.subsetDir, "instrument-serif-latin-400-normal.00000000.woff2"),
      "old",
    );

    await writeFontSubsets(options);

    expect(subsetFiles()).toHaveLength(1);
    expect(subsetFiles()[0]).not.toContain("00000000");
  });

  test("leaves the files untouched when they would not change", async () => {
    await writeFontSubsets(options);
    const firstWrites = [statSync(subsetPath()).mtimeMs, statSync(options.cssOutput).mtimeMs];

    await writeFontSubsets(options);

    expect([statSync(subsetPath()).mtimeMs, statSync(options.cssOutput).mtimeMs]).toEqual(
      firstWrites,
    );
  });
});

describe("fontSubsets Vite plugin", () => {
  test("generates the subsets when the build starts", async () => {
    const plugin = fontSubsets(options);
    const buildStart = plugin.buildStart as () => Promise<void>;

    await buildStart();

    expect(statSync(subsetPath()).isFile()).toBe(true);
  });

  test("exposes the subsets to preload as a virtual module", async () => {
    const plugin = fontSubsets(options);
    const resolveId = plugin.resolveId as (id: string) => string | undefined;
    const load = plugin.load as (id: string) => Promise<string | undefined>;

    const id = resolveId("virtual:font-preloads");
    const code = id ? await load(id) : undefined;

    expect(code).toBe(`export default ${JSON.stringify([`/fonts/subset/${subsetFiles()[0]}`])};`);
  });
});
