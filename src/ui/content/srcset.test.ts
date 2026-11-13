import { describe, expect, test } from "vitest";
import { withUniqueDescriptors } from "./srcset";

describe("withUniqueDescriptors", () => {
  test("keeps a srcset whose descriptors are all different", () => {
    expect(withUniqueDescriptors("/a-380.webp 380w, /a-760.webp 760w")).toBe(
      "/a-380.webp 380w, /a-760.webp 760w",
    );
  });

  test("drops candidates repeating a descriptor, as an image is never enlarged", () => {
    expect(withUniqueDescriptors("/a-380.webp 380w, /a.webp 600w, /a.webp 600w")).toBe(
      "/a-380.webp 380w, /a.webp 600w",
    );
  });

  test("tolerates irregular spacing", () => {
    expect(withUniqueDescriptors(" /a.webp 600w ,/a.webp 600w ")).toBe("/a.webp 600w");
  });
});
