import { describe, expect, test } from "vitest";
import { codepointsOf, formatUnicodeRange, parseUnicodeRange } from "./unicode-range";

describe("parseUnicodeRange", () => {
  test("lists the code points of single values and intervals", () => {
    expect(parseUnicodeRange("U+0041-0043, U+00E9")).toEqual([0x41, 0x42, 0x43, 0xe9]);
  });

  test("tolerates line breaks and lowercase digits", () => {
    expect(parseUnicodeRange("\n    U+00e9,\n    U+2013-2014")).toEqual([0xe9, 0x2013, 0x2014]);
  });
});

describe("formatUnicodeRange", () => {
  test("merges consecutive code points into intervals, in order", () => {
    expect(formatUnicodeRange([0xe9, 0x41, 0x43, 0x42, 0x2014])).toBe(
      "U+0041-0043, U+00E9, U+2014",
    );
  });

  test("ignores duplicates", () => {
    expect(formatUnicodeRange([0x41, 0x41, 0x42])).toBe("U+0041-0042");
  });

  test("writes code points beyond the basic plane with their digits", () => {
    expect(formatUnicodeRange([0x1f600])).toBe("U+1F600");
  });
});

describe("codepointsOf", () => {
  test("lists the code points of a text, beyond the basic plane included", () => {
    expect(codepointsOf("Aé😀")).toEqual([0x41, 0xe9, 0x1f600]);
  });
});
