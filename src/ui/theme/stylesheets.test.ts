import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const UI_FOLDER = join(process.cwd(), "src", "ui");

function sourceFiles(): string[] {
  return readdirSync(UI_FOLDER, { recursive: true, encoding: "utf8" })
    .filter((path) => /\.(css|tsx)$/.test(path) && !path.endsWith(".generated.css"))
    .map((path) => join(UI_FOLDER, path));
}

describe("stylesheets", () => {
  // The spacing scale holds the design system steps (space-6 = 32px): numeric line
  // heights would silently follow it instead of the usual 4px multiples.
  test("never use numeric line-height utilities", () => {
    const offenders = sourceFiles().flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/\bleading-\d+\b/g)].map(
        (match) => `${file}: ${match[0]}`,
      ),
    );

    expect(offenders).toEqual([]);
  });
});
