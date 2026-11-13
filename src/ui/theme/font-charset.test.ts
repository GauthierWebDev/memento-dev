import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { codepointsOf, parseUnicodeRange } from "@/build/fonts/unicode-range";
import { FONT_CHARSET, LATIN_RANGE } from "./font-faces";

/** Control characters (line breaks, tabulations) are laid out, never drawn. */
const isControl = (codepoint: number) => /\p{Cc}/u.test(String.fromCodePoint(codepoint));

/** Files whose text is displayed with the site fonts: content and interface. */
function displayedFiles(): string[] {
  const contentFiles = readdirSync("content", { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".mdx"))
    .map((path) => join("content", path));
  const interfaceFiles = readdirSync("src/ui", { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".tsx") && !path.includes(".test."))
    .map((path) => join("src/ui", path));
  return [...contentFiles, ...interfaceFiles];
}

describe("font charset", () => {
  // A Latin character missing from the subsets would make pages download the full Latin files.
  test("covers every Latin character of the content and the interface", () => {
    const charset = new Set(codepointsOf(FONT_CHARSET));
    const latin = new Set(parseUnicodeRange(LATIN_RANGE));

    const missing = displayedFiles().flatMap((file) =>
      [...new Set(codepointsOf(readFileSync(file, "utf8")))]
        .filter(
          (codepoint) => latin.has(codepoint) && !charset.has(codepoint) && !isControl(codepoint),
        )
        .map(
          (codepoint) =>
            `${file}: U+${codepoint.toString(16).toUpperCase().padStart(4, "0")} ${String.fromCodePoint(codepoint)}`,
        ),
    );

    expect(missing).toEqual([]);
  });
});
