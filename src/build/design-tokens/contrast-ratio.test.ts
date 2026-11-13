import { describe, expect, test } from "vitest";
import { contrastRatio } from "./contrast-ratio";

describe("contrastRatio", () => {
  test("is 21 between black and white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  test("is 1 between identical colors", () => {
    expect(contrastRatio("#c8f53c", "#c8f53c")).toBe(1);
  });

  test("is symmetric", () => {
    expect(contrastRatio("#ffffff", "#767676")).toBeCloseTo(contrastRatio("#767676", "#ffffff"));
  });

  test("matches the WCAG reference value for #767676 on white", () => {
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  test("accepts the short hexadecimal notation", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 5);
  });

  test("rejects a color that is not hexadecimal", () => {
    expect(() => contrastRatio("rgb(0 0 0)", "#fff")).toThrow(/hexadecimal/);
  });
});
