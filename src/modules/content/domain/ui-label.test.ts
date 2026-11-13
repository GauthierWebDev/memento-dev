import { describe, expect, test } from "vitest";
import { toUiLabel } from "./ui-label";

describe("toUiLabel", () => {
  test("removes a leading emoji", () => {
    expect(toUiLabel("🎣 Qu'est-ce qu'un hook ?")).toBe("Qu'est-ce qu'un hook ?");
  });

  test("removes an emoji written with a variation selector", () => {
    expect(toUiLabel("⚠️ Attention")).toBe("Attention");
  });

  test("removes emoji sequences joined by zero-width joiners and skin tones", () => {
    expect(toUiLabel("Équipe 👩🏽‍💻👨‍👩‍👧 projet")).toBe("Équipe projet");
  });

  test("removes flags and keycaps", () => {
    expect(toUiLabel("🇫🇷 Étape 1️⃣")).toBe("Étape");
  });

  test("keeps typographic symbols that are not displayed as emoji", () => {
    expect(toUiLabel("Licence © 2026 — TypeScript™")).toBe("Licence © 2026 — TypeScript™");
  });

  test("collapses the remaining whitespace", () => {
    expect(toUiLabel("  Hooks   🎣  et   state ")).toBe("Hooks et state");
  });
});
